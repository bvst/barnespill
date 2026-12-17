'use strict';
// Tallmonsteret: et mattespill for barn på 4–6 år.
// Fem leker: telle, mate monsteret, hvor er det flest, pluss og minus, og hva kommer nå.
// Alt spillet ber om blir lest opp, så barn som ikke kan lese kan spille selv.
// Ingen tidspress og ingen «feil»-straff: ved feil svar teller monsteret sammen med barnet.
// Hver lek blir litt vanskeligere når barnet får til mye, og litt lettere når det blir vanskelig.
(() => {
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('tallmonsteret-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tallmonsteret-' + k, JSON.stringify(v)); } catch (e) { /* */ } }
};

// ---------- DATA START (leses også av tools/phrases.js) ----------
const NW = ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// one: slik det sies om én (bare maten trenger det, til «Gi meg ett eple!»).
const THINGS = [
  { id: 'eple', e: '🍎', fl: 'epler', one: 'ett eple' },
  { id: 'banan', e: '🍌', fl: 'bananer', one: 'én banan' },
  { id: 'jordbaer', e: '🍓', fl: 'jordbær', one: 'ett jordbær' },
  { id: 'gulrot', e: '🥕', fl: 'gulrøtter', one: 'én gulrot' },
  { id: 'kjeks', e: '🍪', fl: 'kjeks', one: 'én kjeks' },
  { id: 'fisk', e: '🐟', fl: 'fisker', fly: true },
  { id: 'ballong', e: '🎈', fl: 'ballonger', fly: true },
  { id: 'stjerne', e: '⭐', fl: 'stjerner' },
  { id: 'and', e: '🦆', fl: 'ender', fly: true },
  { id: 'sommerfugl', e: '🦋', fl: 'sommerfugler', fly: true },
  { id: 'bil', e: '🚗', fl: 'biler', fly: true },
  { id: 'blomst', e: '🌷', fl: 'blomster' },
  { id: 'kanin', e: '🐰', fl: 'kaniner', fly: true },
  { id: 'ball', e: '⚽', fl: 'baller' }
];
const T = {
  hello: 'Hei! Jeg er Tallmonsteret. Trykk på en lek!',
  giggle: 'Hi hi! Det kiler!',
  again: 'Prøv igjen!',
  together: 'Vi teller sammen.',
  yum: 'Nam nam!',
  tooMany: 'Oi, for mange! Her får du en tilbake.',
  more: 'Jeg vil ha flere!',
  feedDone: 'Trykk på haken når jeg har fått nok.',
  most: 'Hvor er det flest?',
  fewest: 'Hvor er det færrest?',
  biggest: 'Hvilket tall er størst?',
  smallest: 'Hvilket tall er minst?',
  sum: 'Hvor mange blir det til sammen?',
  left: 'Hvor mange er igjen?',
  comeMore: 'Her kommer flere!',
  goAway: 'Noen drar sin vei.',
  next: 'Hva kommer nå?',
  missing: 'Hvilket tall mangler?',
  star: 'Hurra! Du fikk en stjerne!'
};
const PRAISE = ['Riktig!', 'Så flink du er!', 'Supert!', 'Bra jobba!', 'Ja, det stemmer!'];
const countQ = (t) => 'Hvor mange ' + t.fl + ' er det?';
const feedQ = (t, n) => 'Gi meg ' + (n === 1 ? t.one : NW[n] + ' ' + t.fl) + '!';
const eqText = (a, op, b) => cap(NW[a]) + (op === '+' ? ' pluss ' : ' minus ') + NW[b] + ' er ' + NW[op === '+' ? a + b : a - b] + '!';
const numText = (n) => cap(NW[n]);
// Alt spillet kan si. tools/phrases.js lager taleklipp av denne lista.
function allPhrases() {
  const p = [...Object.values(T), ...PRAISE];
  for (let n = 1; n <= 10; n++) p.push(numText(n));
  for (const t of THINGS) p.push(countQ(t));
  for (const t of THINGS.filter((x) => x.one)) for (let n = 1; n <= 10; n++) p.push(feedQ(t, n));
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
    if (a + b <= 10) p.push(eqText(a, '+', b));
    if (b < a) p.push(eqText(a, '-', b));
  }
  return [...new Set(p)];
}
// ---------- DATA END ----------

const FOODS = THINGS.filter((t) => t.one);

// ---------- Lyd ----------
// iPhone/iPad: Web Audio er stum når enheten står på lydløs. Ved å be om "avspilling"
// (eller spille en stille lydfil i løkke på eldre iOS) høres lyden likevel, slik som i en video.
const playbackSession = (() => {
  let au = null;
  document.addEventListener('visibilitychange', () => { if (au && document.hidden) au.pause(); });
  return function () {
    try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
      if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
      if (!au) {
        au = document.createElement('audio');
        au.setAttribute('x-webkit-airplay', 'deny');
        au.loop = true; au.preload = 'auto';
        au.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
      }
      const p = au.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* lyd er valgfritt */ }
  };
})();

const Snd = {
  ctx: null, master: null, on: store.get('sound', true),
  init() {
    playbackSession();
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  ok() { return this.ctx && this.on; },
  setOn(v) { this.on = v; store.set('sound', v); if (this.master) this.master.gain.value = v ? 0.9 : 0; if (!v) Speech.stop(); },
  tone(freq, t0, dur, type, vol, slide) {
    if (!this.ok()) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const t = c.currentTime + (t0 || 0);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },
  pop() { this.tone(520, 0, 0.12, 'sine', 0.25, 900); },
  tick(n) { this.tone(440 * Math.pow(2, (n % 12) / 12), 0, 0.15, 'triangle', 0.18); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.08, 0.22, 'triangle', 0.2)); },
  soft() { this.tone(330, 0, 0.18, 'sine', 0.18, 260); this.tone(262, 0.16, 0.25, 'sine', 0.15, 220); },
  chomp() { [0, 0.13].forEach((d) => this.tone(180, d, 0.09, 'square', 0.08, 90)); },
  whoosh() { this.tone(300, 0, 0.35, 'sine', 0.12, 1200); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, i === 5 ? 0.6 : 0.2, 'triangle', 0.22)); }
};

// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
// Ellers leses teksten opp av enhetens egen norske stemme (nb/no/nn), hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.TM_VOICE || []), buf: {}, src: null,
  has(text) { return this.have.has(voiceKey(text)); },
  get(k) {
    if (!this.buf[k]) {
      this.buf[k] = fetch('voice/' + k + '.mp3')
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)))
        .catch((e) => { delete this.buf[k]; throw e; });
    }
    return this.buf[k];
  },
  // Spiller klippet og svarer når det er ferdig. Avviser hvis klippet ikke kunne spilles.
  play(text, gen) {
    return this.get(voiceKey(text)).then((b) => new Promise((res) => {
      if (gen !== Speech.gen || !Snd.ok()) return res();
      const s = Snd.ctx.createBufferSource(); s.buffer = b; s.connect(Snd.master);
      s.onended = () => res();
      this.src = s; s.start();
      setTimeout(res, b.duration * 1000 + 400);
    }));
  },
  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } }
};
const Speech = {
  voice: null, gen: 0, last: null,
  find() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    this.voice = vs.find((v) => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null;
  },
  // Sier én eller flere setninger etter hverandre. Svarer når alt er sagt (eller stoppet).
  say(texts, remember) {
    if (typeof texts === 'string') texts = [texts];
    if (remember) this.last = texts;
    this.stop();
    const gen = this.gen;
    return (async () => {
      for (const t of texts) {
        if (gen !== this.gen) return;
        await this.one(t, gen);
      }
    })();
  },
  repeat() { if (this.last) this.say(this.last); },
  one(text, gen) {
    if (window.__said) window.__said.push(text);
    if (!Snd.on) return wait(250);
    if (Snd.ctx && Clips.has(text)) return Clips.play(text, gen).catch(() => this.tts(text, gen));
    return this.tts(text, gen);
  },
  tts(text, gen) {
    if (!window.speechSynthesis) return wait(300);
    if (!this.voice) this.find();
    if (!this.voice) return wait(300);
    return new Promise((res) => {
      if (gen !== this.gen) return res();
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.voice; u.lang = this.voice.lang; u.rate = 0.9; u.pitch = 1.1;
        u.onend = fin; u.onerror = fin;
        speechSynthesis.speak(u);
      } catch (e) { fin(); }
      // iOS glemmer av og til å si fra at den er ferdig.
      setTimeout(fin, 1200 + text.length * 110);
    });
  },
  stop() { this.gen++; Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};
if (window.speechSynthesis) { Speech.find(); try { speechSynthesis.addEventListener('voiceschanged', () => Speech.find()); } catch (e) { /* */ } }

// ---------- Monsteret ----------
function monsterSVG() {
  return `<svg viewBox="0 0 200 215" class="monster-svg" aria-hidden="true">
  <g class="m-all">
    <path d="M58 52 L44 8 L82 40 Z" fill="#ffc93c" stroke="#e0a400" stroke-width="3" stroke-linejoin="round"/>
    <path d="M142 52 L156 8 L118 40 Z" fill="#ffc93c" stroke="#e0a400" stroke-width="3" stroke-linejoin="round"/>
    <ellipse class="m-arm m-arm-l" cx="22" cy="132" rx="16" ry="28" fill="#4fbf7c"/>
    <ellipse class="m-arm m-arm-r" cx="178" cy="132" rx="16" ry="28" fill="#4fbf7c"/>
    <ellipse cx="68" cy="203" rx="26" ry="12" fill="#3fa868"/>
    <ellipse cx="132" cy="203" rx="26" ry="12" fill="#3fa868"/>
    <ellipse cx="100" cy="118" rx="84" ry="84" fill="#5fd08a"/>
    <ellipse cx="100" cy="158" rx="50" ry="38" fill="#b4f0c8"/>
    <text class="m-num" x="100" y="173" text-anchor="middle"></text>
    <circle cx="46" cy="118" r="11" fill="#ff7f9b" opacity=".85"/>
    <circle cx="154" cy="118" r="11" fill="#ff7f9b" opacity=".85"/>
    <g class="m-eyes">
      <circle cx="70" cy="86" r="23" fill="#fff"/><circle cx="130" cy="86" r="23" fill="#fff"/>
      <circle class="m-pupil" cx="73" cy="90" r="11" fill="#2b2140"/><circle class="m-pupil" cx="133" cy="90" r="11" fill="#2b2140"/>
      <circle cx="77" cy="85" r="4" fill="#fff"/><circle cx="137" cy="85" r="4" fill="#fff"/>
    </g>
    <path class="m-smile" d="M72 122 Q100 150 128 122" stroke="#2b2140" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path class="m-hmm" d="M80 134 Q100 124 120 134" stroke="#2b2140" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="m-open">
      <ellipse cx="100" cy="132" rx="28" ry="22" fill="#7a1f3d"/>
      <ellipse cx="100" cy="144" rx="16" ry="8" fill="#ff6f91"/>
      <rect x="88" y="110" width="10" height="10" rx="2" fill="#fff"/><rect x="102" y="110" width="10" height="10" rx="2" fill="#fff"/>
    </g>
  </g>
</svg>`;
}
function makeMonster(cls) {
  const m = el('div', 'monster ' + (cls || ''), monsterSVG());
  m.mood = (mood, ms) => {
    m.classList.remove('happy', 'hmm', 'open', 'chew', 'dance');
    if (mood) m.classList.add(mood);
    clearTimeout(m._t);
    if (mood && ms) m._t = setTimeout(() => m.classList.remove(mood), ms);
  };
  m.setNum = (n) => { m.querySelector('.m-num').textContent = n == null ? '' : n; };
  return m;
}

// ---------- Tegning av tall og ting ----------
// Tierramme: to rader med fem ruter. Den hjelper barn å se tall uten å telle én og én.
function frameHTML(n) {
  const cells = n > 5 ? 10 : 5;
  let h = '<span class="frame' + (cells === 5 ? ' half' : '') + '">';
  for (let i = 0; i < cells; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>';
  return h + '</span>';
}
function numButton(n, dots) {
  const b = el('button', 'ans num', '<b>' + n + '</b>' + (dots ? frameHTML(n) : ''));
  b.dataset.v = n;
  b.setAttribute('aria-label', String(n));
  return b;
}
// Tre (eller fire) svar rundt det riktige, sortert fra minst til størst.
function choices(n, lo, hi, k) {
  const s = new Set([n]);
  const near = shuffle([n - 1, n + 1, n - 2, n + 2, n + 3, n - 3]).filter((x) => x >= lo && x <= hi);
  for (const x of near) { if (s.size >= (k || 3)) break; s.add(x); }
  return [...s].sort((a, b) => a - b);
}
// Plasserer n ting i en boks. Posisjoner i prosent og størrelse i --u (1/100 av boksens korteste side),
// så alt holder seg på plass når skjermen snus.
function layout(box, n, scatter, sizeK) {
  const r = box.getBoundingClientRect();
  const W = Math.max(r.width, 100), H = Math.max(r.height, 100), U = Math.min(W, H) / 100;
  const pos = [];
  if (!scatter) {
    const cols = n <= 5 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
    const s = Math.min(W / (cols + 0.4), H / (rows + 0.4)) * 0.78 * (sizeK || 1);
    const gx = W / cols, gy = Math.min(H / rows, s * 1.35), y0 = (H - gy * rows) / 2 + gy / 2;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      const x0 = (W - gx * inRow) / 2 + gx / 2;
      pos.push({ x: x0 + (i % cols) * gx, y: y0 + row * gy, s });
    }
  } else {
    const area = (W * H) / Math.max(n, 3);
    const s = Math.min(Math.sqrt(area) * 0.55, Math.min(W, H) * 0.32) * (sizeK || 1);
    for (let i = 0; i < n; i++) {
      let best = null, bestD = -1;
      for (let tries = 0; tries < 80; tries++) {
        const p = { x: s * 0.6 + Math.random() * (W - s * 1.2), y: s * 0.6 + Math.random() * (H - s * 1.2), s };
        const d = Math.min(...pos.map((q) => Math.hypot(q.x - p.x, q.y - p.y)), 1e9);
        if (d > bestD) { best = p; bestD = d; }
        if (d > s * 1.25) break;
      }
      pos.push(best);
    }
  }
  return pos.map((p) => ({ x: (p.x / W) * 100, y: (p.y / H) * 100, s: p.s / U }));
}
function placeItems(box, emoji, n, scatter, sizeK) {
  fitBox(box);
  return layout(box, n, scatter, sizeK).map((p) => {
    const it = el('div', 'item', emoji);
    it.style.left = p.x + '%'; it.style.top = p.y + '%';
    it.style.fontSize = 'calc(var(--u) * ' + p.s.toFixed(2) + ')';
    box.appendChild(it);
    return it;
  });
}
function fitBox(box) {
  const r = box.getBoundingClientRect();
  box.style.setProperty('--u', (Math.min(r.width, r.height) / 100) + 'px');
}
window.addEventListener('resize', () => document.querySelectorAll('.box').forEach(fitBox));
// Leseretning: ovenfra og ned, fra venstre mot høyre (radvis).
const readingOrder = (items) => items.slice().sort((a, b) => {
  const ay = parseFloat(a.style.top), by = parseFloat(b.style.top);
  return Math.abs(ay - by) > 8 ? ay - by : parseFloat(a.style.left) - parseFloat(b.style.left);
});

// ---------- Spillets tilstand ----------
const ACTS = ['telle', 'mate', 'flest', 'regne', 'neste'];
const G = {
  act: null, round: null, lock: false, done: 0, tries: 0, gen: 0,
  level: store.get('level', { telle: 1, mate: 1, flest: 1, regne: 1, neste: 1 }),
  streak: {}, struggle: {},
  stars: store.get('stars', { telle: 0, mate: 0, flest: 0, regne: 0, neste: 0 })
};
const ROUNDS = 5;
const stage = $('#stage'), answers = $('#answers');
let buddy = null;

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
}
function goMenu() {
  Speech.stop(); G.gen++; G.act = null;
  show('menu'); renderMenu();
}
function renderMenu() {
  let total = 0;
  for (const a of ACTS) {
    total += G.stars[a] || 0;
    const b = document.querySelector('.act[data-act="' + a + '"] .stars');
    if (b) b.textContent = G.stars[a] ? '⭐ ' + G.stars[a] : '';
  }
  $('#jarCount').textContent = total;
  $('#soundBtn').textContent = Snd.on ? '🔊' : '🔇';
}
function startAct(a) {
  G.act = a; G.done = 0; G.gen++;
  show('play');
  document.body.dataset.act = a;
  renderProgress();
  nextRound();
}
function renderProgress() {
  const p = $('#progress'); p.innerHTML = '';
  for (let i = 0; i < ROUNDS; i++) p.appendChild(el('i', i < G.done ? 'on' : ''));
}
function nextRound() {
  G.tries = 0; G.lock = false; G.gen++;
  stage.innerHTML = ''; answers.innerHTML = '';
  stage.className = 'stage'; answers.className = 'answers';
  buddy = null;
  const lv = G.level[G.act];
  G.round = MAKERS[G.act](lv, G.gen);
}
function addBuddy() {
  buddy = makeMonster('buddy');
  buddy.addEventListener('click', () => { buddy.mood('happy', 700); Speech.repeat(); });
  stage.appendChild(buddy);
  return buddy;
}
// Riktig svar: ros, monsteret blir glad, og neste runde (eller en stjerne etter fem runder).
async function correct(say, gen) {
  G.lock = true;
  Snd.good();
  if (buddy) buddy.mood('happy', 1400);
  const a = G.act;
  if (G.tries === 0) {
    G.struggle[a] = 0;
    G.streak[a] = (G.streak[a] || 0) + 1;
    if (G.streak[a] >= 3 && G.level[a] < 5) { G.level[a]++; G.streak[a] = 0; }
  } else {
    G.streak[a] = 0;
    if (G.tries >= 2) {
      G.struggle[a] = (G.struggle[a] || 0) + 1;
      if (G.struggle[a] >= 2 && G.level[a] > 1) { G.level[a]--; G.struggle[a] = 0; }
    }
  }
  store.set('level', G.level);
  G.done++;
  renderProgress();
  burst(answers.querySelector('.ans.right') || stage);
  await Speech.say([...(say || []), pick(PRAISE)]);
  if (gen !== G.gen) return;
  await wait(500);
  if (gen !== G.gen) return;
  if (G.done >= ROUNDS) celebrate(); else nextRound();
}
// Feil svar: knappen rister og blir grå. Etter første feil hjelper monsteret til (help).
async function wrong(btn, help, gen) {
  G.tries++;
  Snd.soft();
  if (buddy) buddy.mood('hmm', 1500);
  if (btn) { btn.classList.add('no'); btn.disabled = true; }
  if (help && G.tries >= 1) {
    G.lock = true;
    await help();
    if (gen !== G.gen) return;
    G.lock = false;
  } else {
    await Speech.say(T.again);
  }
}
// Teller tingene ett for ett med tall over hver ting, og sier tallene høyt.
async function countAlong(items, gen, intro) {
  if (intro !== false) await Speech.say(T.together);
  for (const it of items) it.querySelector('.badge')?.remove();
  for (let i = 0; i < items.length; i++) {
    if (gen !== G.gen) return;
    const it = items[i];
    it.classList.add('counted');
    it.appendChild(el('span', 'badge', String(i + 1)));
    Snd.tick(i);
    await Promise.all([Speech.say(numText(i + 1)), wait(650)]);
  }
}
// Trykk på ting i en boks: virker med en gang fingeren treffer (ikke først når den slippes),
// og et trykk ved siden av (i mellomrommet mellom tingene) går til den nærmeste tingen.
// fn(it) får bare ting der ok(it) er sann. Et klikk (tastatur, tester) virker også.
function tapItems(items, ok, fn) {
  const box = items[0] && items[0].parentElement;
  if (!box) return;
  const near = (x, y) => {
    let best = null, bd = Infinity;
    for (const it of items) {
      if (!ok(it)) continue;
      const r = it.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < bd && d < Math.max(r.width, r.height) * 0.95) { bd = d; best = it; }
    }
    return best;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.isPrimary === false) return;
    const it = near(e.clientX, e.clientY);
    if (it) { e.preventDefault(); fn(it); }
  });
  items.forEach((it) => it.addEventListener('click', () => { if (ok(it)) fn(it); }));
}
// Barnet kan trykke på tingene for å telle selv: hver ting får et tall.
function tapToCount(items) {
  let k = 0;
  tapItems(items, (it) => !it.classList.contains('counted') && !it.classList.contains('gone'), (it) => {
    k++;
    it.classList.add('counted');
    it.appendChild(el('span', 'badge', String(k)));
    Snd.tick(k - 1);
    Speech.say(numText(Math.min(k, 10)));
  });
}
function bindAnswers(onPick) {
  answers.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => {
    if (G.lock || b.disabled) return;
    Snd.init();
    onPick(b);
  }));
}

// ---------- Lekene ----------
const MAKERS = {
  // 1) Telle: hvor mange er det? Lett: få ting på rad og prikker på knappene. Vanskelig: opptil ti, spredt.
  telle(lv, gen) {
    const R = [[1, 3], [1, 5], [3, 7], [4, 10], [6, 10]][lv - 1];
    const n = rnd(R[0], R[1]);
    const t = pick(THINGS);
    const box = el('div', 'box');
    stage.appendChild(box);
    addBuddy();
    const items = placeItems(box, t.e, n, lv >= 3);
    tapToCount(items);
    for (const v of choices(n, 1, 10)) answers.appendChild(numButton(v, lv <= 2));
    const q = countQ(t);
    Speech.say(q, true);
    bindAnswers((b) => {
      const v = +b.dataset.v;
      if (v === n) { b.classList.add('right'); correct([numText(n)], gen); } else {
        wrong(b, async () => { await countAlong(readingOrder(items), gen); await Speech.say(q); }, gen);
      }
    });
    return { ans: n };
  },

  // 2) Mate monsteret: gi monsteret akkurat så mange som det ber om.
  // Lett: monsteret sier fra selv når det har fått nok. Vanskelig: barnet trykker på haken når det er ferdig.
  mate(lv, gen) {
    const R = [[1, 3], [2, 5], [3, 6], [4, 8], [5, 10]][lv - 1];
    const n = rnd(R[0], R[1]);
    const t = pick(FOODS);
    const auto = lv <= 2;
    stage.classList.add('feed');
    const basket = el('div', 'box basket');
    const right = el('div', 'feedside');
    const bubble = el('div', 'bubble', '<b>' + n + '</b>' + (lv <= 3 ? frameHTML(n) : ''));
    const mon = makeMonster('big');
    right.append(bubble, mon);
    stage.append(basket, right);
    const items = placeItems(basket, t.e, Math.min(n + 3, 13), false, 0.9);
    let eaten = [];
    mon.setNum(0);
    const q = feedQ(t, n);
    Speech.say(auto ? [q] : [q, T.feedDone], true);
    mon.addEventListener('click', () => Speech.repeat());
    tapItems(items, (it) => !it.classList.contains('eaten'), (it) => {
      if (G.lock) return;
      Snd.init();
      if (auto && eaten.length >= n) return;
      it.classList.add('eaten');
      eaten.push(it);
      const k = eaten.length;
      flyTo(it, mon.querySelector('.m-open') || mon, () => {
        if (gen !== G.gen) return;
        Snd.chomp(); mon.mood('chew', 500); mon.setNum(eaten.length);
      });
      mon.mood('open');
      Speech.say(numText(Math.min(k, 10)));
      if (auto && k === n) {
        G.lock = true;
        setTimeout(() => { if (gen === G.gen) { mon.mood('happy', 1500); correct([T.yum], gen); } }, 700);
      }
    });
    if (!auto) {
      const done = el('button', 'ans done', '✔');
      done.setAttribute('aria-label', 'Ferdig');
      answers.appendChild(done);
      done.addEventListener('click', async () => {
        if (G.lock) return;
        Snd.init();
        if (eaten.length === n) { done.classList.add('right'); mon.mood('happy', 1500); correct([T.yum], gen); return; }
        G.tries++;
        Snd.soft();
        if (eaten.length < n) { mon.mood('open', 1200); await Speech.say([T.more, q]); return; }
        // For mange: monsteret gir tilbake det siste.
        G.lock = true;
        mon.mood('hmm', 1500);
        await Speech.say(T.tooMany);
        while (eaten.length > n && gen === G.gen) {
          const it = eaten.pop();
          it.classList.remove('eaten');
          Snd.whoosh();
          mon.setNum(eaten.length);
          await wait(450);
        }
        if (gen === G.gen) { G.lock = false; Speech.say(q); }
      });
    }
    return { ans: n, items };
  },

  // 3) Hvor er det flest? Senere også færrest, og så store og små tall.
  // Fra nivå 3 er tingene i den største gruppen ofte mindre, så barnet må telle og ikke bare se.
  flest(lv, gen) {
    const digits = lv >= 4;
    const k = lv >= 5 ? 3 : 2;
    const askMost = lv <= 2 ? true : Math.random() < 0.5;
    const max = [5, 7, 8, 10, 10][lv - 1], minDiff = [3, 2, 1, 1, 1][lv - 1];
    let ns;
    for (let g = 0; g < 200; g++) {
      ns = Array.from({ length: k }, () => rnd(1, max));
      const s = ns.slice().sort((a, b) => a - b);
      if (s.every((v, i) => i === 0 || v - s[i - 1] >= minDiff)) break;
    }
    const target = askMost ? Math.max(...ns) : Math.min(...ns);
    const t = pick(THINGS);
    stage.classList.add('groups');
    const boxes = ns.map((n) => {
      const b = el('button', 'ans box group' + (digits ? ' digit' : ''));
      b.dataset.v = n;
      stage.appendChild(b);
      return b;
    });
    addBuddy();
    const itemsOf = boxes.map((b, i) => {
      if (digits) { b.innerHTML = '<b>' + ns[i] + '</b>'; return []; }
      const tricky = lv >= 3 && ns[i] === Math.max(...ns) ? 0.7 : lv >= 3 ? 1.25 : 1;
      return placeItems(b, t.e, ns[i], lv >= 2, tricky);
    });
    const q = digits ? (askMost ? T.biggest : T.smallest) : (askMost ? T.most : T.fewest);
    Speech.say(q, true);
    boxes.forEach((b, i) => b.addEventListener('click', () => {
      if (G.lock || b.disabled) return;
      Snd.init();
      if (ns[i] === target) { b.classList.add('right'); correct([numText(ns[i])], gen); return; }
      wrong(b, async () => {
        if (digits) {
          // Vis prikkene under tallene, så barnet kan se hvor mye hvert tall er.
          boxes.forEach((bx, j) => { if (!bx.querySelector('.frame')) bx.insertAdjacentHTML('beforeend', frameHTML(ns[j])); });
          await Speech.say(q);
          return;
        }
        await Speech.say(T.together);
        for (const its of itemsOf) await countAlong(readingOrder(its), gen, false);
        await Speech.say(q);
      }, gen);
    }));
    return { ans: target, boxes };
  },

  // 4) Pluss og minus med ting man ser: flere kommer, eller noen drar sin vei.
  regne(lv, gen) {
    const max = [3, 5, 5, 7, 10][lv - 1];
    const minus = lv >= 3 && Math.random() < 0.5;
    let a, b;
    if (!minus) { a = rnd(1, max - 1); b = rnd(1, max - a); } else { a = rnd(2, max); b = rnd(1, a - 1); }
    const res = minus ? a - b : a + b;
    const t = pick(THINGS.filter((x) => !minus || x.fly));
    const box = el('div', 'box wide');
    const eq = el('div', 'equation', `<span>${a}</span><span class="op">${minus ? '−' : '+'}</span><span>${b}</span><span class="op">=</span><span class="q">?</span>`);
    stage.classList.add('calc');
    stage.append(box, eq);
    addBuddy();
    G.lock = true;
    const total = minus ? a : a + b;
    const all = placeItems(box, t.e, total, false, total > 5 ? 1 : 0.85);
    const late = minus ? all.slice(a - b) : all.slice(a);
    const stay = minus ? all.slice(0, a - b) : all.slice(0, a);
    if (!minus) late.forEach((it) => it.classList.add('waiting'));
    for (const v of choices(res, minus ? 1 : 2, 10)) answers.appendChild(numButton(v, lv <= 2));
    answers.classList.add('dim');
    const q = minus ? T.left : T.sum;
    (async () => {
      await wait(500);
      await Speech.say(minus ? T.goAway : T.comeMore);
      if (gen !== G.gen) return;
      Snd.whoosh();
      late.forEach((it, i) => setTimeout(() => it.classList.add(minus ? 'gone' : 'arrive'), i * 120));
      if (!minus) late.forEach((it) => it.classList.remove('waiting'));
      await wait(900 + late.length * 120);
      if (gen !== G.gen) return;
      G.lock = false;
      answers.classList.remove('dim');
      Speech.say(q, true);
    })();
    const counted = minus ? stay : all;
    tapToCount(counted);
    bindAnswers((btn) => {
      const v = +btn.dataset.v;
      if (v === res) {
        btn.classList.add('right');
        eq.querySelector('.q').textContent = res;
        eq.classList.add('solved');
        correct([eqText(a, minus ? '-' : '+', b)], gen);
      } else {
        wrong(btn, async () => { await countAlong(readingOrder(counted), gen); await Speech.say(q); }, gen);
      }
    });
    return { ans: res };
  },

  // 5) Hva kommer nå? Mønstre med ting, så tallrekker: neste tall og tallet som mangler.
  neste(lv, gen) {
    const row = el('div', 'seq');
    stage.classList.add('seqstage');
    stage.appendChild(row);
    addBuddy();
    const kind = lv <= 2 ? 'pattern' : lv === 3 ? (Math.random() < 0.3 ? 'pattern' : 'next') : lv === 4 ? pick(['next', 'missing']) : pick(['pattern', 'missing', 'back', 'next']);
    if (kind === 'pattern') {
      const pats = lv <= 1 ? ['AB'] : ['AB', 'AAB', 'ABB', 'ABC'];
      const p = pick(pats);
      const ts = shuffle(THINGS.slice()).slice(0, 3);
      const seq = [];
      const len = p.length * (p.length === 2 ? 3 : 2) + 1;
      for (let i = 0; i < len; i++) seq.push(ts[p.charCodeAt(i % p.length) - 65]);
      const ans = seq.pop();
      seq.forEach((s) => row.appendChild(el('div', 'cell', s.e)));
      const hole = el('div', 'cell hole', '?');
      row.appendChild(hole);
      const opts = shuffle(ts.slice());
      opts.forEach((o) => { const b = el('button', 'ans pic', o.e); b.dataset.v = o.id; answers.appendChild(b); });
      Speech.say(T.next, true);
      bindAnswers((b) => {
        if (b.dataset.v === ans.id) { b.classList.add('right'); hole.textContent = ans.e; hole.classList.add('filled'); correct([], gen); } else wrong(b, null, gen);
      });
      return { ans: ans.id };
    }
    // Tallrekker
    let nums, holeAt;
    if (kind === 'next') { const s = rnd(1, lv <= 3 ? 4 : 6); nums = [s, s + 1, s + 2, s + 3, s + 4]; holeAt = 4; }
    else if (kind === 'missing') { const s = rnd(1, 6); nums = [s, s + 1, s + 2, s + 3, s + 4]; holeAt = rnd(1, 3); }
    else { const s = rnd(5, 10); nums = [s, s - 1, s - 2, s - 3, s - 4]; holeAt = rnd(1, 4); }
    const ans = nums[holeAt];
    const cells = nums.map((n, i) => row.appendChild(el('div', 'cell numcell' + (i === holeAt ? ' hole' : ''), i === holeAt ? '?' : String(n))));
    for (const v of choices(ans, 1, 10)) answers.appendChild(numButton(v, false));
    const q = kind === 'next' ? T.next : T.missing;
    Speech.say(q, true);
    bindAnswers((b) => {
      const v = +b.dataset.v;
      if (v === ans) {
        b.classList.add('right'); cells[holeAt].textContent = ans; cells[holeAt].classList.add('filled');
        correct([numText(ans)], gen);
      } else {
        wrong(b, async () => {
          // Les rekka høyt, og pek på hullet.
          await Speech.say(T.together);
          for (let i = 0; i < nums.length; i++) {
            if (gen !== G.gen) return;
            cells[i].classList.add('lit');
            if (i === holeAt) { await wait(700); } else { Snd.tick(nums[i] - 1); await Promise.all([Speech.say(numText(nums[i])), wait(600)]); }
            cells[i].classList.remove('lit');
          }
          await Speech.say(q);
        }, gen);
      }
    });
    return { ans };
  }
};

// Maten flyr inn i munnen til monsteret.
function flyTo(it, target, done) {
  const a = it.getBoundingClientRect(), b = target.getBoundingClientRect();
  const f = el('div', 'flyer', it.textContent);
  f.style.left = a.left + 'px'; f.style.top = a.top + 'px';
  f.style.width = a.width + 'px'; f.style.height = a.height + 'px';
  f.style.fontSize = getComputedStyle(it).fontSize;
  document.body.appendChild(f);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${dx}px, ${dy}px) scale(.3)`; f.style.opacity = '.4'; }));
  setTimeout(() => { f.remove(); done && done(); }, 480);
}

// Små stjerner som spretter ut fra riktig svar.
function burst(from) {
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const s = el('div', 'spark', pick(['⭐', '✨', '💫']));
    s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
    document.body.appendChild(s);
    const ang = (i / 10) * Math.PI * 2, d = 70 + Math.random() * 60;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      s.style.transform = `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d}px) scale(.4)`; s.style.opacity = '0';
    }));
    setTimeout(() => s.remove(), 900);
  }
}

// ---------- Feiring etter fem runder ----------
const party = $('#party');
let confetti = null;
async function celebrate() {
  const a = G.act;
  G.stars[a] = (G.stars[a] || 0) + 1;
  store.set('stars', G.stars);
  party.classList.remove('hidden');
  const m = party.querySelector('.monster');
  m.mood('dance');
  $('#partyStars').textContent = '⭐ ' + Object.values(G.stars).reduce((x, y) => x + y, 0);
  Snd.fanfare();
  startConfetti();
  await Speech.say(T.star);
}
function startConfetti() {
  const c = $('#confetti'), g = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff9f1c'];
  const ps = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
    r: (4 + Math.random() * 6) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: pick(cols)
  }));
  const id = {};
  confetti = id;
  const t0 = performance.now();
  (function loop(t) {
    if (confetti !== id) return;
    g.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.a += p.va;
      if (p.y > c.height + 20 && t - t0 < 2500) { p.y = -20; p.x = Math.random() * c.width; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
    }
    if (t - t0 < 6000) requestAnimationFrame(loop); else g.clearRect(0, 0, c.width, c.height);
  })(t0);
}
function closeParty() { confetti = null; const c = $('#confetti'); c.getContext('2d').clearRect(0, 0, c.width, c.height); party.classList.add('hidden'); }

// ---------- Knapper ----------
document.addEventListener('pointerdown', () => Snd.init(), { capture: true });
document.querySelectorAll('.act').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.pop(); startAct(b.dataset.act); }));
$('#homeBtn').addEventListener('click', () => { Snd.pop(); goMenu(); });
$('#repeatBtn').addEventListener('click', () => { Snd.init(); Speech.repeat(); });
$('#soundBtn').addEventListener('click', () => { Snd.init(); Snd.setOn(!Snd.on); renderMenu(); });
$('#moreBtn').addEventListener('click', () => { Snd.pop(); closeParty(); startAct(G.act); });
$('#partyHome').addEventListener('click', () => { Snd.pop(); closeParty(); goMenu(); });
const menuMon = makeMonster('hello');
$('#menuMonster').appendChild(menuMon);
let greeted = false;
menuMon.addEventListener('click', () => {
  Snd.init();
  menuMon.mood('happy', 1200);
  Speech.say(greeted ? T.giggle : T.hello);
  greeted = true;
});
party.querySelector('.party-mon').appendChild(makeMonster('dancer'));
// Monsterets øyne følger fingeren.
document.addEventListener('pointermove', (e) => {
  document.querySelectorAll('.monster').forEach((m) => {
    const r = m.getBoundingClientRect();
    if (!r.width) return;
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 300));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.4)) / 300));
    m.style.setProperty('--px', (dx * 6).toFixed(1) + 'px'); m.style.setProperty('--py', (dy * 5).toFixed(1) + 'px');
  });
});
renderMenu();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Til testene og verktøyene.
window.TM = { G, THINGS, T, PRAISE, allPhrases, voiceKey, startAct, nextRound, goMenu, Speech, Snd, makeMonster, closeParty };
})();
