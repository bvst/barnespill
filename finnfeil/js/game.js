// Finn fem feil – spill-logikk.
(function () {
  const $ = (id) => document.getElementById(id);
  const W = FF.W, H = FF.H, NUM = 5;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('finnfeil-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('finnfeil-' + k, JSON.stringify(v)); } catch (e) { /* ingen lagring */ } },
  };

  // ---------- lyd ----------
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
  let actx = null, soundOn = store.get('sound', true);
  // Lager (eller vekker) lydmotoren. Kalles ved hvert trykk, så den er klar før spillet snakker.
  function audio() {
    if (!soundOn) return null;
    try {
      playbackSession();
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { /* ingen lyd */ }
    return actx;
  }
  document.addEventListener('pointerdown', audio, true);
  function tone(freq, t0, dur, type, vol) {
    if (!soundOn) return;
    try {
      if (!audio()) return;
      const t = actx.currentTime + t0, o = actx.createOscillator(), gn = actx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* ingen lyd */ }
  }
  const sfx = {
    found() { tone(784, 0, 0.18, 'triangle'); tone(1047, 0.09, 0.22, 'triangle'); tone(1319, 0.18, 0.3, 'triangle'); },
    miss() { tone(220, 0, 0.15, 'sine', 0.12); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.18)); },
    hint() { tone(660, 0, 0.12, 'sine', 0.1); tone(880, 0.1, 0.18, 'sine', 0.1); },
  };

  // ---------- stemme ----------
  // Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
  // Ellers leses teksten opp av enhetens egen norske stemme, hvis den har en. Bare én setning om gangen.
  // Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
  const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const Clips = {
    have: new Set(window.FF_VOICE || []), buf: {}, src: null, gain: null, n: 0,
    has(text) { return this.have.has(voiceKey(text)); },
    // Henter og dekoder klippet første gang det trengs, og husker det etterpå.
    get(k) {
      if (!this.buf[k]) {
        this.buf[k] = fetch('voice/' + k + '.mp3')
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((ab) => new Promise((res, rej) => actx.decodeAudioData(ab, res, rej)))
          .catch((e) => { delete this.buf[k]; throw e; });
      }
      return this.buf[k];
    },
    play(text, onFail, onEnd) {
      const id = ++this.n;
      this.get(voiceKey(text)).then((b) => {
        if (id !== this.n || !actx || !soundOn) return onEnd();
        if (!this.gain) { this.gain = actx.createGain(); this.gain.gain.value = 0.9; this.gain.connect(actx.destination); }
        const s = actx.createBufferSource(); s.buffer = b; s.connect(this.gain);
        s.onended = () => { if (this.src === s) { this.src = null; onEnd(); } };
        this.src = s; s.start();
      }).catch(() => { if (id === this.n) onFail(); });
    },
    stop() { this.n++; const s = this.src; this.src = null; if (s) { try { s.stop(); } catch (e) { /* */ } } },
  };
  const Voice = {
    v: null, n: 0, busy: false, next: null, timer: 0,
    init() {
      if (!('speechSynthesis' in window)) return;
      // Bare en norsk stemme (bokmål, eller norsk/nynorsk) – aldri en annen stemme som prøver å lese norsk.
      const pick = () => {
        const vs = speechSynthesis.getVoices() || [];
        this.v = vs.find((v) => /^nb/i.test(v.lang)) || vs.find((v) => /^(no|nn)/i.test(v.lang)) || null;
      };
      pick();
      if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = pick;
    },
    clean: (t) => t.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim(),
    // Sier teksten nå (og avbryter det som blir sagt).
    say(text) {
      this.stop();
      if (!soundOn) return;
      text = this.clean(text);
      const id = ++this.n, done = () => { if (id === this.n) this.done(); };
      this.busy = true;
      clearTimeout(this.timer); this.timer = setTimeout(done, 8000); // i tilfelle slutten aldri meldes
      if (actx && Clips.has(text)) { Clips.play(text, () => this.tts(text, done), done); return; }
      this.tts(text, done);
    },
    // Sier teksten når det som blir sagt nå, er ferdig.
    sayAfter(text) { if (this.busy) this.next = text; else this.say(text); },
    done() {
      this.busy = false; clearTimeout(this.timer);
      const t = this.next; this.next = null;
      if (t) this.say(t);
    },
    tts(text, done) {
      if (!this.v) return done();
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.v; u.lang = this.v.lang; u.rate = 0.92; u.pitch = 1.1;
        u.onend = u.onerror = done;
        speechSynthesis.speak(u);
      } catch (e) { done(); }
    },
    stop() {
      this.n++; this.busy = false; this.next = null; clearTimeout(this.timer);
      Clips.stop(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ }
    },
  };
  Voice.init();
  const SAY = {
    intro: 'Finn fem feil! Trykk der bildene er forskjellige.',
    again: 'Finn fem nye feil!',
    win: 'Du fant alle fem! Så flink du er!',
    winAll: 'Du klarte alle hundre bildene!',
    calm: 'Rolig nå. Se nøye etter!',
    hint: 'Se der den gule ringen er!',
    nudge: 'Trenger du hjelp? Trykk på lyspæra!',
  };

  // ---------- tegning ----------
  function drawScene(g, scene, altIds) {
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    scene.items.forEach((it) => { g.save(); it.draw(g, !!(it.id && altIds.has(it.id))); g.restore(); });
    g.restore();
  }
  function renderTo(canvas, scene, altIds, px) {
    canvas.width = Math.round(W * px); canvas.height = Math.round(H * px);
    const g = canvas.getContext('2d');
    g.setTransform(px, 0, 0, px, 0, 0);
    drawScene(g, scene, altIds);
    return canvas;
  }

  // ---------- meny ----------
  const TOTAL = FF.TOTAL;
  const curLevel = () => Math.min(TOTAL, Math.max(1, store.get('level', 1) | 0));
  // vanskelighetsgrad: 0 = lett … 3 = supervanskelig (se FF.DIFFS i levels.js)
  let diff = Math.max(0, Math.min(FF.DIFFS.length - 1, store.get('diff', 0) | 0));
  function buildDiffs() {
    const row = $('diffs');
    row.innerHTML = '';
    FF.DIFFS.forEach((X, i) => {
      const b = document.createElement('button');
      b.className = 'diff' + (i === diff ? ' on' : '');
      b.innerHTML = '<span class="e">' + X.emoji + '</span><span>' + X.name + '</span>';
      b.setAttribute('aria-pressed', i === diff);
      b.onclick = () => { if (diff === i) return; diff = i; store.set('diff', diff); sfx.hint(); buildMenu(); };
      row.appendChild(b);
    });
  }
  function buildMenu() {
    buildDiffs();
    const n = curLevel(), sc = FF.level(n, diff);
    renderTo($('preview'), sc, new Set(), 2);
    $('levelText').textContent = n === 1 ? 'Bilde 1 av ' + TOTAL : 'Du er på bilde ' + n + ' av ' + TOTAL;
    $('levelBar').style.width = ((n - 1) / TOTAL * 100) + '%';
  }
  $('startBtn').onclick = () => start(curLevel());
  $('preview').onclick = () => start(curLevel());
  function updateSoundBtn() { $('soundBtn').textContent = soundOn ? '🔊' : '🔇'; }
  $('soundBtn').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); updateSoundBtn(); if (soundOn) sfx.hint(); else Voice.stop(); };

  // ---------- spill ----------
  const st = { scene: null, level: 1, diffs: [], found: new Set(), marks: [], misses: [], pausedUntil: 0, hint: null, lastFind: 0, px: 1, base: [null, null], over: false, nudged: false, intro: false };
  const cvs = [$('picA'), $('picB')];

  function pickDiffs(scene) {
    const pool = scene.items.filter((it) => it.hit).sort(() => Math.random() - 0.5);
    const out = [];
    for (const it of pool) {
      if (out.length >= NUM) break;
      if (out.every((o) => Math.hypot(o.hit[0] - it.hit[0], o.hit[1] - it.hit[1]) >= o.hit[2] + it.hit[2])) out.push(it);
    }
    return out;
  }

  function start(n) {
    st.level = n; st.scene = FF.level(n, diff);
    st.diffs = pickDiffs(st.scene);
    st.found = new Set(); st.marks = []; st.misses = []; st.hint = null; st.over = false; st.nudged = false;
    st.lastFind = performance.now();
    $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('game').classList.remove('hidden');
    $('toast').classList.add('hidden');
    document.body.style.background = st.scene.bg;
    $('levelNo').textContent = FF.DIFFS[diff].emoji + ' ' + n + '/' + TOTAL;
    const f = $('found'); f.innerHTML = '';
    for (let k = 0; k < NUM; k++) { const s = document.createElement('span'); s.textContent = '⭐'; f.appendChild(s); }
    layout();
    Voice.say(st.intro ? SAY.again : SAY.intro); st.intro = true;
  }

  function layout() {
    if (!st.scene || $('game').classList.contains('hidden')) return;
    const board = $('board'), r = board.getBoundingClientRect(), gap = 12;
    const sideW = Math.min((r.width - gap) / 2, (r.height - 10) * W / H);
    const stackW = Math.min(r.width, ((r.height - 10 - gap) / 2) * W / H);
    const stack = stackW > sideW;
    board.classList.toggle('stack', stack);
    const w = Math.max(80, Math.floor(stack ? stackW : sideW)), h = Math.floor(w * H / W);
    st.px = (w / W) * Math.min(window.devicePixelRatio || 1, 3);
    const alt = new Set(st.diffs.map((d) => d.id));
    cvs.forEach((c, k) => {
      c.style.width = w + 'px'; c.style.height = h + 'px';
      c.width = Math.round(W * st.px); c.height = Math.round(H * st.px);
      st.base[k] = renderTo(st.base[k] || document.createElement('canvas'), st.scene, k ? alt : new Set(), st.px);
    });
  }
  window.addEventListener('resize', () => { layout(); sizeFx(); });

  function toLogical(c, e) {
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }

  function onTap(k, e) {
    if (st.over || !st.scene) return;
    e.preventDefault();
    const now = performance.now();
    if (now < st.pausedUntil) return;
    const [x, y] = toLogical(cvs[k], e);
    let best = null, bd = Infinity;
    st.diffs.forEach((d) => {
      if (st.found.has(d.id)) return;
      const dist = Math.hypot(d.hit[0] - x, d.hit[1] - y);
      if (dist <= d.hit[2] + 10 && dist < bd) { best = d; bd = dist; }
    });
    if (best) return find(best, e);
    // bom
    sfx.miss();
    st.marks.push({ kind: 'miss', k, x, y, t: now });
    cvs[k].classList.remove('shake'); void cvs[k].offsetWidth; cvs[k].classList.add('shake');
    st.misses = st.misses.filter((t) => now - t < 3000); st.misses.push(now);
    if (st.misses.length >= 4) { st.misses = []; st.pausedUntil = now + 1500; toast('Rolig nå – se nøye etter 👀'); Voice.say(SAY.calm); }
  }
  cvs.forEach((c, k) => c.addEventListener('pointerdown', (e) => onTap(k, e)));

  function find(d, e) {
    const now = performance.now();
    st.found.add(d.id); st.lastFind = now;
    if (st.hint && st.hint.d === d) st.hint = null;
    st.marks.push({ kind: 'ring', d, t: now });
    sfx.found();
    const n = st.found.size, spans = $('found').children;
    spans[n - 1].classList.add('on', 'pop');
    toast(d.say); Voice.say(d.say);
    if (e) burst(e.clientX, e.clientY, 18);
    $('hintBtn').classList.remove('nudge');
    if (n >= NUM) {
      st.over = true;
      const last = st.level >= TOTAL;
      if (st.level >= curLevel()) store.set('level', last ? 1 : st.level + 1);
      setTimeout(() => {
        sfx.win(); confetti();
        Voice.sayAfter(last ? SAY.winAll : SAY.win);
        $('winTitle').textContent = last ? 'Du klarte alle ' + TOTAL + ' bildene!' : 'Du fant alle fem!';
        $('winText').textContent = last ? 'Nå kan du begynne på nytt med nye feil 🎉' : 'Bilde ' + st.level + ' av ' + TOTAL + ' – så flink du er!';
        $('win').classList.remove('hidden');
      }, 900);
    }
  }

  let toastTimer = 0;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2000);
  }

  $('hintBtn').onclick = () => {
    if (st.over) return;
    const left = st.diffs.filter((d) => !st.found.has(d.id));
    if (!left.length) return;
    st.hint = { d: left[Math.floor(Math.random() * left.length)], t: performance.now() };
    sfx.hint(); Voice.say(SAY.hint); $('hintBtn').classList.remove('nudge'); st.lastFind = performance.now();
  };
  $('backBtn').onclick = showMenu;
  $('menuBtn').onclick = showMenu;
  $('againBtn').onclick = () => start(st.level);
  $('nextBtn').onclick = () => start(st.level >= TOTAL ? 1 : st.level + 1);

  function showMenu() {
    st.scene = null; Voice.stop();
    $('game').classList.add('hidden'); $('win').classList.add('hidden'); $('menu').classList.remove('hidden');
    document.body.style.background = '';
    buildMenu();
  }

  // ---------- tegnesløyfe ----------
  function frame(now) {
    requestAnimationFrame(frame);
    if (!st.scene) return;
    if (!st.over && now - st.lastFind > 25000) {
      $('hintBtn').classList.add('nudge');
      if (!st.nudged) { st.nudged = true; Voice.say(SAY.nudge); }
    }
    cvs.forEach((c, k) => {
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(st.base[k], 0, 0);
      g.setTransform(st.px, 0, 0, st.px, 0, 0);
      st.marks.forEach((m) => {
        const a = Math.max(0, (now - m.t) / 1000);
        if (m.kind === 'ring') {
          const s = a < 0.35 ? 1.25 * Math.sin(a / 0.35 * Math.PI / 2) : 1 + 0.25 * Math.max(0, 1 - (a - 0.35) * 4);
          const [x, y, r] = m.d.hit;
          g.beginPath(); g.arc(x, y, r * s, 0, Math.PI * 2);
          g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
          g.lineWidth = 4.5; g.strokeStyle = '#ff2e6e'; g.stroke();
        } else if (m.kind === 'miss' && m.k === k && a < 0.7) {
          g.globalAlpha = 1 - a / 0.7;
          g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#ff3b3b';
          g.beginPath(); g.moveTo(m.x - 8, m.y - 8); g.lineTo(m.x + 8, m.y + 8); g.moveTo(m.x + 8, m.y - 8); g.lineTo(m.x - 8, m.y + 8); g.stroke();
          g.globalAlpha = 1;
        }
      });
      if (st.hint) {
        const a = Math.max(0, (now - st.hint.t) / 1000);
        if (a > 3) st.hint = null;
        else {
          const [x, y, r] = st.hint.d.hit;
          g.globalAlpha = 0.9 * (1 - a / 3);
          g.beginPath(); g.arc(x, y, r + 14 + 6 * Math.sin(a * 8), 0, Math.PI * 2);
          g.setLineDash([8, 6]); g.lineWidth = 5; g.strokeStyle = '#ffd400'; g.stroke(); g.setLineDash([]);
          g.globalAlpha = 1;
        }
      }
    });
    st.marks = st.marks.filter((m) => m.kind !== 'miss' || now - m.t < 800);
    drawFx(now);
  }

  // ---------- konfetti ----------
  const fx = $('fx'), fg = fx.getContext('2d');
  let parts = [], fxDpr = 1, lastT = 0;
  function sizeFx() { fxDpr = Math.min(window.devicePixelRatio || 1, 2); fx.width = innerWidth * fxDpr; fx.height = innerHeight * fxDpr; }
  sizeFx();
  const COLS = ['#ff2e6e', '#ffd23f', '#3fbf5f', '#4dabf7', '#9b6bff', '#ff9f1c'];
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.8 + Math.random() * 0.4, age: 0, c: COLS[i % COLS.length], s: 5 + Math.random() * 5, star: true, rot: 0 });
    }
  }
  function confetti() {
    for (let i = 0; i < 140; i++) {
      parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5, vx: (Math.random() - 0.5) * 80, vy: 120 + Math.random() * 160,
        life: 4, age: 0, c: COLS[i % COLS.length], s: 6 + Math.random() * 6, star: false, rot: Math.random() * 6 });
    }
  }
  function drawFx(now) {
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fx.width, fx.height);
    if (!parts.length) return;
    fg.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    parts.forEach((p) => {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5;
      if (p.star) p.vy += 400 * dt;
      fg.globalAlpha = Math.max(0, 1 - p.age / p.life);
      fg.save(); fg.translate(p.x, p.y); fg.rotate(p.rot);
      if (p.star) { fg.translate(-p.x, -p.y); FF.D.star(fg, p.x, p.y, p.s, p.c, 0, 0); }
      else { fg.fillStyle = p.c; fg.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      fg.restore();
    });
    fg.globalAlpha = 1;
    parts = parts.filter((p) => p.age < p.life && p.y < innerHeight + 40);
  }

  updateSoundBtn();
  buildMenu();
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // for testing
  window.FFTEST = { st, start, setDiff: (i) => { diff = i; store.set('diff', i); buildMenu(); }, find, scenes: FF.SCENES, pickDiffs, drawScene, renderTo, store, Voice, Clips, voiceKey, SAY };
})();
