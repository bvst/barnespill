'use strict';
/* Ramakien – spillmotor: tittel, meny, fortelling med oppgaver, ordkort, ordbok, quiz. */
var RK = window.RK = window.RK || {};
(function () {
const $ = (s) => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const A = RK.audio;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- lagring ---------- */
const SAVE = 'ramakien-v1';
let save = { words: [], stars: {}, prog: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { /* ny start */ }
/* Thai-ordkortene kan skrus av, så historien går uten avbrudd. Ordene havner i ordboka likevel. */
const cardsOn = () => save.cards !== false;
function showCards() {
  for (const b of document.querySelectorAll('.thaiBtn')) {
    b.classList.toggle('off', !cardsOn());
    b.setAttribute('aria-pressed', cardsOn());
    if (!b.classList.contains('icon')) b.textContent = 'ก Thai-ord: ' + (cardsOn() ? 'på' : 'av');
  }
}
function store() { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* privat modus */ } }

/* ---------- skjermer ---------- */
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  document.body.dataset.screen = id;
  G.screen = id;
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function rich(text) {
  return esc(text).replace(/\{th:([^=}]+)=([^}]+)\}/g, (m, th, lat) => `<span class="nm">${lat}<small lang="th">${th}</small></span>`).replace(/\{(\w+)\}/g, (m, k) => {
    const n = RK.NAMES[k]; if (!n) return k;
    return `<span class="nm">${esc(n.no)}<small lang="th">${n.th}</small></span>`;
  });
}

/* ---------- tittel og meny ---------- */
function titleScreen() {
  show('title');
  $('#titleArt').innerHTML = svgWrap(`<g transform="translate(260 840) scale(1.05)">${RK.art.actor('ram', 'happy')}</g><g transform="translate(560 850) scale(0.8)">${RK.art.actor('sida', 'happy')}</g><g transform="translate(1250 860) scale(1.15) scale(-1 1)">${RK.art.actor('totsakan', 'angry')}</g><g transform="translate(860 830) scale(0.8)">${RK.art.actor('deer')}</g>`, 'forest');
}
function svgWrap(inner, bg) {
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${bg ? RK.BG[bg]() : ''}${inner}</svg>`;
}
function menu(speak) {
  show('menu');
  const stars = Object.keys(save.stars).length;
  $('#menuStars').textContent = '⭐ ' + stars + '   📖 ' + save.words.length;
  const list = $('#parts'); list.innerHTML = '';
  for (const p of RK.PARTS) {
    const card = document.createElement('div');
    card.className = 'part' + (p.ready ? '' : ' locked');
    const prog = save.prog[p.id];
    card.innerHTML = `<div class="pnum">Del ${p.id}${save.stars[p.id] ? ' ⭐' : ''}</div><b>${esc(p.title)}</b><div class="pth" lang="th">${p.th}</div><div class="ptr">${esc(p.tr)}</div><p>${esc(p.blurb)}</p>` +
      (p.ready ? `<div class="pbtns"><button class="big play">${prog ? '▶ Fortsett' : '▶ Spill'}</button>${prog ? '<button class="small restart">↺ Fra start</button>' : ''}</div>` : '<div class="soon">🔒 Kommer snart</div>');
    if (p.ready) {
      card.querySelector('.play').onclick = () => { A.sfx.tap(); startPart(p, prog ? prog.scene : 0); };
      const r = card.querySelector('.restart'); if (r) r.onclick = () => { A.sfx.tap(); startPart(p, 0); };
    } else card.onclick = () => { A.sfx.wrong(); A.say(RK.LINES.soon); };
    list.appendChild(card);
  }
  if (speak) A.say(RK.LINES.welcome);
}

/* ---------- scenen ---------- */
const G = RK.game = { screen: 'title', part: null, sceneIdx: 0, stepIdx: 0, actors: {}, busy: {}, waitNext: null, running: 0 };
const stage = () => $('#stage');

function buildScene(scene) {
  const svg = stage();
  svg.querySelector('#bg').innerHTML = bgHtml(scene.bg);
  const layer = svg.querySelector('#actors'); layer.innerHTML = '';
  svg.querySelector('#fx').innerHTML = '';
  G.actors = {}; G.busy = {};
  for (const [id, a] of Object.entries(scene.actors)) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'actor k-' + a.kind + (a.fly ? ' fly' : ''));
    g.dataset.id = id;
    const inner = document.createElementNS(NS, 'g'); inner.setAttribute('class', 'bob');
    g.appendChild(inner); layer.appendChild(g);
    const st = { el: g, inner, kind: a.kind, x: a.x, y: a.y, s: a.s || 1, flip: !!a.flip, mood: 'calm', hide: !!a.hide };
    G.actors[id] = st;
    draw(id); place(id, 0);
  }
  $('#chapter').textContent = scene.title;
  const dots = $('#dots'); dots.innerHTML = '';
  G.part.scenes.forEach((s, i) => { const d = document.createElement('i'); if (i < G.sceneIdx) d.className = 'done'; if (i === G.sceneIdx) d.className = 'now'; dots.appendChild(d); });
}
/* Bakgrunnen er 1600 bred. På brede skjermer speiles den ut til sidene, og bakken fortsetter nedover. */
function bgHtml(bg) {
  RK.sideView = true; const side = RK.BG[bg](); RK.sideView = false; // sidene uten sol og måne
  return `<rect x="-1700" y="-1500" width="5000" height="1510" fill="${RK.SKY[bg]}"/><defs><g id="bgside">${side}</g></defs>` +
    `<use href="#bgside" transform="matrix(-1 0 0 1 3 0)"/><use href="#bgside" transform="matrix(-1 0 0 1 3197 0)"/>${RK.BG[bg]()}` +
    `<rect x="-1700" y="880" width="5000" height="1200" fill="${RK.GROUND[bg]}"/>`;
}
/* Scenen skaleres slik at det viktige i bildet (fra y ≈ 140 og ned til føttene, y ≈ 850) får plass over tekstboksen.
   Er skjermen bredere, vises mer til sidene; er den smalere, vises hele bredden og mer himmel over. */
const SCENE_TOP = 140, SCENE_BOTTOM = 850;
let tbMax = { land: 0, port: 0 };
function fit() {
  const svg = stage(); const r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const land = innerWidth > innerHeight;
  let avail = r.height;
  if (land) {
    // Tekstboksen ligger over scenen. Bruk den høyeste tekstboksen vi har sett, så bildet ikke hopper for hver setning.
    const tb = $('#textbox').getBoundingClientRect();
    const h = r.bottom - tb.top;
    if (h > tbMax.land) tbMax.land = h;
    avail = r.height - tbMax.land - 8;
  }
  const s = Math.min(r.width / 1600, avail / (SCENE_BOTTOM - SCENE_TOP));
  const wu = r.width / s, hu = r.height / s;
  const y0 = Math.min(SCENE_TOP, SCENE_BOTTOM - avail / s);
  svg.setAttribute('viewBox', `${(800 - wu / 2).toFixed(1)} ${y0.toFixed(1)} ${wu.toFixed(1)} ${hu.toFixed(1)}`);
}
G.fit = fit;
function draw(id) { const a = G.actors[id]; a.inner.innerHTML = RK.art.actor(a.kind, a.mood); }
function place(id, ms) {
  const a = G.actors[id];
  a.el.style.transition = ms ? `transform ${ms}ms ease-in-out, opacity 300ms` : 'opacity 300ms';
  a.el.style.transform = `translate(${a.x}px, ${a.y}px) scale(${a.flip ? -a.s : a.s}, ${a.s})`;
  a.el.style.opacity = a.hide ? 0 : 1;
  a.el.style.pointerEvents = a.hide ? 'none' : '';
}
function go(id, p, ms) {
  const a = G.actors[id]; if (!a) return 0;
  const now = performance.now();
  const start = Math.max(now, G.busy[id] || 0);
  G.busy[id] = start + ms;
  const run = G.running;
  setTimeout(() => {
    if (run !== G.running) return;
    Object.assign(a, p); place(id, ms);
  }, start - now);
  return start + ms - now;
}
function op(o) {
  const [kind, id, p, ms] = o;
  const a = G.actors[id];
  switch (kind) {
    case 'bg': stage().querySelector('#bg').innerHTML = bgHtml(id); return 0;
    case 'put': Object.assign(a, p); place(id, 0); return 0;
    case 'go': return go(id, p, ms || 800);
    case 'hide': a.hide = true; place(id, 0); return 0;
    case 'show': a.hide = false; place(id, 0); return 0;
    case 'kind': a.kind = p; draw(id); return 0;
    case 'mood': a.mood = p; draw(id); return 0;
    case 'fx': fx(id, p, ms, o[4], o[5]); return 700;
  }
  return 0;
}
function fxEl(html) { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; stage().querySelector('#fx').appendChild(g); return g; }
function fx(type, x, y, x2, y2) {
  if (type === 'poof') {
    A.sfx.poof();
    const g = fxEl(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return `<circle cx="${x + Math.cos(a) * 60}" cy="${y + Math.sin(a) * 60}" r="${50 + (i % 3) * 14}" fill="${['#fff', '#f1e6ff', '#ffe9b0'][i % 3]}"/>`; }).join(''));
    g.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.4)' }], { duration: 900, easing: 'ease-out' }).onfinish = () => g.remove();
    g.style.transformOrigin = `${x}px ${y}px`;
  } else if (type === 'sparkle') {
    A.sfx.sparkle();
    const g = fxEl(Array.from({ length: 10 }, (_, i) => `<text x="${x + Math.cos(i) * 160}" y="${y + Math.sin(i * 1.7) * 140}" font-size="${40 + (i % 3) * 16}" text-anchor="middle">✨</text>`).join(''));
    g.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 1600 }).onfinish = () => g.remove();
  } else if (type === 'arrow' || type === 'ring') {
    A.sfx.whoosh();
    const ang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    const g = fxEl(type === 'arrow'
      ? `<g transform="rotate(${ang})"><path d="M-70 0 H50" stroke="#8b4a1f" stroke-width="8"/><path d="M50 -14 L82 0 L50 14 Z" fill="#999"/><path d="M-70 0 l-20 -14 M-70 0 l-20 14" stroke="#d6333f" stroke-width="7"/></g>`
      : `<g><circle r="22" fill="none" stroke="#F5C242" stroke-width="9"/><path d="M-10 -22 L0 -40 L10 -22 Z" fill="#69d0ff"/></g>`);
    g.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${x2}px, ${y2}px)` }], { duration: 650, easing: 'ease-in', fill: 'forwards' }).onfinish = () => setTimeout(() => g.remove(), 200);
  }
}

/* ---------- fortellingen ---------- */
function startPart(p, sceneIdx) {
  A.init();
  G.part = p; G.sceneIdx = sceneIdx || 0;
  show('play');
  fit();
  runScene();
}
async function runScene() {
  const run = ++G.running;
  const scene = G.part.scenes[G.sceneIdx];
  save.prog[G.part.id] = { scene: G.sceneIdx }; store();
  stage().classList.add('fade');
  await sleep(250);
  if (run !== G.running) return;
  buildScene(scene);
  stage().classList.remove('fade');
  A.sfx.gong();
  for (G.stepIdx = 0; G.stepIdx < scene.steps.length; G.stepIdx++) {
    await runStep(scene.steps[G.stepIdx], run);
    if (run !== G.running) return;
  }
  G.sceneIdx++; G.stepIdx = 0;
  if (G.sceneIdx < G.part.scenes.length) runScene();
  else { delete save.prog[G.part.id]; store(); startQuiz(G.part); }
}
async function runStep(step, run) {
  let wait = 0;
  for (const o of step.do || []) wait = Math.max(wait, op(o));
  setNext(false);
  if (step.task) {
    setText(step.say, true);
    A.say(step.say);
    await TASKS[step.task](step, run);
    if (run !== G.running) return;
    A.sfx.right();
    await sleep(700);
    return;
  }
  setText(step.n);
  const spoken = A.say(step.n);
  // Knappen blir aktiv når talen er ferdig (eller man kan trykke før for å hoppe over).
  setNext(true, false);
  const skipped = await Promise.race([spoken.then(() => false), waitNext().then(() => true)]);
  if (run !== G.running) return;
  if (skipped) { A.stop(); } else {
    if (wait > 0) await sleep(Math.max(0, wait - 1500));
  }
  if (step.word) { if (cardsOn()) { await wordCard(step.word); if (run !== G.running) return; } else learn(step.word); }
  if (!skipped) { setNext(true, true); await waitNext(); }
  A.sfx.tap();
}
function setText(t, task) {
  const box = $('#text');
  box.innerHTML = (task ? '👉 ' : '') + rich(t);
  box.classList.toggle('task', !!task);
}
function setNext(on, ready) {
  const b = $('#next');
  b.hidden = !on; b.classList.toggle('ready', !!ready);
}
function waitNext() { return new Promise((r) => { G.waitNext = r; }); }
function nextPressed() { if (G.waitNext) { const r = G.waitNext; G.waitNext = null; r(); } }

/* ---------- ordkort ---------- */
function learn(key) { if (!save.words.includes(key)) { save.words.push(key); store(); return true; } return false; }
async function wordCard(key) {
  const w = RK.WORDS[key];
  const isNew = learn(key);
  const card = $('#card');
  card.innerHTML = `<div class="wc"><div class="new">${isNew ? '✨ Nytt thai-ord!' : 'Thai-ord'}</div><div class="emo">${w.e}</div>
    <div class="th" lang="th">${w.th}</div><div class="tr">«${esc(w.tr)}»</div><div class="no">= ${esc(w.no)}</div>
    <div class="say">Si det høyt sammen med meg!</div>
    <div class="row"><button class="small hear">🔊 Hør igjen</button><button class="big ok">✓ Videre</button></div>
    ${A.hasVoice('th') ? '' : '<div class="novoice">Denne enheten mangler thai stemme. Les uttalen over.</div>'}</div>`;
  card.hidden = false;
  A.sfx.sparkle();
  const speakIt = async () => { if (await A.say(w.th, 'th')) await A.say(RK.LINES.means + ' ' + w.no + '.'); };
  card.querySelector('.hear').onclick = (e) => { e.stopPropagation(); speakIt(); };
  card.querySelector('.th').onclick = () => A.say(w.th, 'th');
  await sleep(300);
  speakIt();
  await new Promise((r) => { card.querySelector('.ok').onclick = () => { A.sfx.tap(); r(); }; });
  A.stop();
  card.hidden = true;
}

/* ---------- oppgaver ---------- */
function stagePoint(ev) {
  const svg = stage(); const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
function onStage(handler) {
  const svg = stage();
  const fn = (ev) => handler(ev);
  svg.addEventListener('pointerdown', fn);
  return track(() => svg.removeEventListener('pointerdown', fn));
}
/* Alle lyttere fra oppgaver huskes, så de kan fjernes hvis man går ut midt i en oppgave. */
const offs = new Set();
function track(off) { const f = () => { offs.delete(f); off(); }; offs.add(f); return f; }
function clearTasks() { for (const f of [...offs]) f(); }
function actorFrom(ev) { const g = ev.target.closest && ev.target.closest('.actor'); return g ? g.dataset.id : null; }
function glow(id, on) { const a = G.actors[id]; if (a) a.el.classList.toggle('glow', on); }
function label(id, top, bottom) {
  const a = G.actors[id];
  const y = a.y - RK.art.height(a.kind) * a.s - 30;
  const g = fxEl(`<g class="label"><rect x="${a.x - 115}" y="${y - 66}" width="230" height="90" rx="24" fill="#fffaf0" stroke="#D99A1E" stroke-width="5"/>
    <text x="${a.x}" y="${y - 22}" text-anchor="middle" font-size="${top.length > 7 ? 30 : 38}" font-weight="700" fill="#3a2430" lang="th">${top}</text>
    <text x="${a.x}" y="${y + 14}" text-anchor="middle" font-size="28" fill="#6a4a50">${esc(bottom)}</text></g>`);
  return g;
}

const TASKS = {
  /* Trykk på hver figur: navnet sies på thai og vises. */
  tapNames(step, run) {
    return new Promise((resolve) => {
      const left = new Set(step.targets);
      step.targets.forEach((t) => glow(t, true));
      const off = onStage(async (ev) => {
        const id = actorFrom(ev); if (!left.has(id)) return;
        left.delete(id); glow(id, false); A.sfx.pop();
        const n = RK.NAMES[G.actors[id].kind] || RK.NAMES[id];
        label(id, n.th, n.no);
        go(id, { y: G.actors[id].y - 40 }, 200); go(id, { y: G.actors[id].y }, 250);
        if (!left.size) off();
        await A.say(n.th, 'th');
        await A.say(RK.hello(RK.NAMES[G.actors[id].kind] ? G.actors[id].kind : id));
        if (!left.size && run === G.running) resolve();
      });
    });
  },
  /* Trykk for å gå: gruppen går mot høyre. */
  walk(step) {
    return new Promise((resolve) => {
      let n = 0;
      const off = onStage(() => {
        if (n >= step.taps) return;
        n++; A.sfx.step();
        for (const id of step.group) go(id, { x: G.actors[id].x + step.dx }, 450);
        if (n === step.taps) { off(); setTimeout(resolve, 600); }
      });
    });
  },
  /* Tell ansiktene: tallene sies på thai. */
  count(step) {
    return new Promise((resolve) => {
      const a = G.actors[step.target];
      const faces = [...a.el.querySelectorAll('.face')];
      const counted = new Set(); let n = 0; let busy = false;
      a.el.classList.add('glow');
      const off = onStage(async (ev) => {
        if (busy || n >= 10) return;
        if (actorFrom(ev) !== step.target) return;
        let f = ev.target.closest('.face');
        if (!f || counted.has(f)) f = faces.find((x) => !counted.has(x));
        counted.add(f); n++;
        const num = f.querySelector('.num'); num.querySelector('text').textContent = n; num.setAttribute('opacity', 1);
        A.sfx.pop();
        const N = RK.NUMBERS[n - 1];
        $('#bignum').innerHTML = `<b>${n}</b><span lang="th">${N.th}</span><i>${N.tr}</i>`;
        $('#bignum').hidden = false;
        busy = true;
        await A.say(N.th, 'th');
        busy = false;
        if (n === 10) { off(); a.el.classList.remove('glow'); await sleep(600); $('#bignum').hidden = true; resolve(); }
      });
    });
  },
  /* Tell ting: trykk på hver av dem. Tallet sies på thai. Tingen kan flytte seg (dest), forsvinne (hide) eller bli til noe annet (kindTo). */
  countTap(step) {
    return new Promise((resolve) => {
      const left = new Set(step.targets); let n = 0; let busy = false;
      step.targets.forEach((t) => glow(t, true));
      const off = onStage(async (ev) => {
        const id = actorFrom(ev); if (busy || !left.has(id)) return;
        left.delete(id); glow(id, false); n++;
        A.sfx.pop();
        if (step.kindTo) { fx('sparkle', G.actors[id].x, G.actors[id].y - 80); op(['kind', id, step.kindTo]); }
        if (step.dest) { const [x, y, sc] = step.dest[n - 1]; go(id, { x, y: Math.min(G.actors[id].y, y) - 160 }, 300); go(id, { x, y, s: sc || G.actors[id].s }, 300); }
        if (step.hide) { const a = G.actors[id]; go(id, { x: a.x + (a.x < 800 ? -900 : 900), y: a.y - 300 }, 700); }
        const N = RK.NUMBERS[n - 1];
        $('#bignum').innerHTML = `<b>${n}</b><span lang="th">${N.th}</span><i>${N.tr}</i>`;
        $('#bignum').hidden = false;
        busy = true;
        await A.say(N.th, 'th');
        busy = false;
        if (!left.size) { off(); await sleep(600); $('#bignum').hidden = true; resolve(); }
      });
    });
  },
  /* Finn hjorten bak en av buskene. */
  find(step) {
    return new Promise((resolve) => {
      step.bushes.forEach((b) => glow(b, true));
      const off = onStage(async (ev) => {
        const id = actorFrom(ev); if (!step.bushes.includes(id)) return;
        const b = G.actors[id];
        b.el.querySelector('.bush').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 400 });
        A.sfx.rustle();
        if (id !== step.hideIn) {
          glow(id, false);
          const g = fxEl(`<text x="${b.x}" y="${b.y - 170}" font-size="70" text-anchor="middle">${['🦋', '🐿️', '🐸', '🐦'][step.bushes.indexOf(id) % 4]}</text>`);
          g.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-120px)' }], { duration: 1200 }).onfinish = () => g.remove();
          A.say(RK.LINES.notHere);
          return;
        }
        off(); step.bushes.forEach((x) => glow(x, false));
        const d = G.actors[step.deer];
        d.hide = false; d.x = b.x; d.y = b.y; place(step.deer, 0);
        go(step.deer, { x: b.x - 140, y: b.y - 200 }, 400); go(step.deer, { x: b.x - 260, y: b.y }, 400);
        fx('sparkle', b.x - 200, b.y - 200);
        await A.say(RK.LINES.found);
        resolve();
      });
    });
  },
  /* Hjorten hopper rundt; trykk på den for å følge etter. */
  chase(step) {
    return new Promise((resolve) => {
      let i = 0;
      glow(step.target, true);
      const off = onStage((ev) => {
        if (actorFrom(ev) !== step.target) return;
        const [x, y, s] = step.spots[i];
        const d = G.actors[step.target];
        A.sfx.whoosh();
        go(step.target, { x: (d.x + x) / 2, y: Math.min(d.y, y) - 220, flip: x < d.x }, 300);
        go(step.target, { x, y, s }, 300);
        const h = G.actors[step.hunter];
        go(step.hunter, { x: Math.max(200, Math.min(x - 350, h.x + 260)), flip: false }, 700);
        i++;
        if (i === step.spots.length) { off(); glow(step.target, false); setTimeout(resolve, 700); } else A.say(RK.LINES.tapAgain);
      });
    });
  },
  /* Trykk på en figur for å se hvem det egentlig er. */
  reveal(step) {
    return new Promise((resolve) => {
      glow(step.target, true);
      const off = onStage((ev) => { if (actorFrom(ev) !== step.target) return; off(); glow(step.target, false); resolve(); });
    });
  },
  /* Trykk fort for å fly. */
  flap(step) {
    return new Promise((resolve) => {
      let n = 0;
      const b = G.actors[step.bird];
      const sx = b.x, sy = b.y;
      const bar = $('#bar'); bar.hidden = false; bar.firstElementChild.style.width = '0%';
      const off = onStage(() => {
        if (n >= step.taps) return;
        n++; (A.sfx[step.sfx] || A.sfx.flap)();
        b.el.classList.remove('flapping'); void b.el.getBBox(); b.el.classList.add('flapping');
        const k = n / step.taps;
        go(step.bird, { x: sx + (step.to[0] - sx) * k, y: sy + (step.to[1] - sy) * k }, 250);
        bar.firstElementChild.style.width = (k * 100) + '%';
        if (n === step.taps) { off(); setTimeout(() => { bar.hidden = true; resolve(); }, 500); }
      });
    });
  },
  /* Dra en ting bort til en figur (eller bare trykk på tingen). */
  drag(step) {
    return new Promise((resolve) => {
      const item = G.actors[step.item], tgt = G.actors[step.target];
      const tx = tgt.x + 60 * tgt.s, ty = tgt.y - 190 * tgt.s;
      glow(step.item, true);
      const sx = item.x, sy = item.y;
      let drag = null, moved = false;
      const svg = stage();
      const finish = () => {
        cleanup(); glow(step.item, false);
        go(step.item, { x: tx, y: ty, s: 0.6 }, 500);
        fx('sparkle', tx, ty);
        setTimeout(resolve, 700);
      };
      const down = (ev) => { if (actorFrom(ev) !== step.item) return; drag = ev.pointerId; moved = false; try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* */ } };
      const move = (ev) => {
        if (drag !== ev.pointerId) return;
        const p = stagePoint(ev);
        if (Math.hypot(p.x - item.x, p.y - item.y) > 10) moved = true;
        item.x = p.x; item.y = p.y; place(step.item, 0);
      };
      const up = (ev) => {
        if (drag !== ev.pointerId) return; drag = null;
        if (!moved || Math.hypot(item.x - tx, item.y - ty) < 260) return finish();
        A.sfx.wrong(); go(step.item, { x: sx, y: sy }, 400);
      };
      svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up);
      const cleanup = track(() => { svg.removeEventListener('pointerdown', down); svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); });
    });
  },
};

/* ---------- quiz ---------- */
async function startQuiz(part) {
  show('quiz');
  const run = ++G.running;
  await A.say(RK.LINES.quizStart);
  // Uten thai-ordkort spør vi ikke om thai-ordene heller, bare om historien.
  const qs = part.quiz.filter((q) => cardsOn() || !q.listen);
  for (let i = 0; i < qs.length; i++) {
    if (run !== G.running) return;
    await quizQuestion(qs[i], i, qs.length, run);
  }
  if (run !== G.running) return;
  finishPart(part);
}
function quizQuestion(q, i, total, run) {
  return new Promise((resolve) => {
    const box = $('#quizBox');
    const w = q.listen ? RK.WORDS[q.listen] : null;
    box.innerHTML = `<div class="qn">Spørsmål ${i + 1} av ${total}</div><h2>${rich(q.q)}</h2>` +
      (w ? `<button class="listen">🔊<span lang="th">${w.th}</span><i>«${esc(w.tr)}»</i></button>` : '') +
      `<div class="opts">${q.opts.map((o, j) => `<button class="opt" data-j="${j}"><span class="e">${o.e}</span>${esc(o.t)}</button>`).join('')}</div>`;
    const ask = async () => { if (await A.say(q.q) && w) A.say(w.th, 'th'); };
    ask();
    if (w) box.querySelector('.listen').onclick = () => A.say(w.th, 'th');
    let locked = false;
    for (const b of box.querySelectorAll('.opt')) {
      b.onclick = async () => {
        if (locked || run !== G.running) return;
        const j = +b.dataset.j;
        if (j === q.a) {
          locked = true; b.classList.add('right'); A.sfx.right();
          await A.say(RK.LINES.right);
          await sleep(300); resolve();
        } else {
          b.classList.add('wrong'); A.sfx.wrong(); A.say(RK.LINES.wrong);
          setTimeout(() => b.classList.remove('wrong'), 600);
        }
      };
    }
  });
}
function finishPart(part) {
  save.stars[part.id] = true; store();
  show('done');
  const words = Object.entries(RK.WORDS).filter(([k, w]) => w.part === part.id);
  const nextPart = RK.PARTS.find((p) => p.id === part.id + 1 && p.ready);
  $('#doneBox').innerHTML = `<div class="star">⭐</div><h2>Hurra! Del ${part.id} er ferdig!</h2>
    <p>${cardsOn() ? `Du har lært ${words.length} thai-ord:` : `${words.length} thai-ord fra denne delen ligger i ordboka:`}</p><div class="chips">${words.map(([k, w]) => `<span lang="th">${w.e} ${w.th}</span>`).join('')}</div>
    ${nextPart ? `<p class="next">Neste: <b>Del ${nextPart.id}</b> – ${esc(nextPart.title)}</p>` : '<p class="next">Nå har du hørt hele eventyret om Ramakien! 🎉</p>'}
    <div class="row"><button class="big" id="toBook">📖 Ordboka</button><button class="big" id="toMenu">🏠 Til menyen</button></div>`;
  A.sfx.fanfare();
  setTimeout(() => A.say(nextPart ? RK.LINES.done : RK.LINES.doneAll), 900);
  $('#toBook').onclick = () => { A.sfx.tap(); book(); };
  $('#toMenu').onclick = () => { A.sfx.tap(); menu(); };
}

/* ---------- ordboka ---------- */
function book() {
  show('book');
  const grid = $('#bookGrid'); grid.innerHTML = '';
  for (const [k, w] of Object.entries(RK.WORDS)) {
    const has = save.words.includes(k);
    const b = document.createElement('button');
    b.className = 'wcard' + (has ? '' : ' unknown');
    b.innerHTML = has ? `<span class="e">${w.e}</span><span class="th" lang="th">${w.th}</span><span class="tr">${esc(w.tr)}</span><span class="no">${esc(w.no)}</span>` : '<span class="e">❓</span><span class="no">Finn ordet i historien!</span>';
    b.onclick = async () => { A.sfx.tap(); if (!has) return; if (await A.say(w.th, 'th')) A.say(RK.LINES.means + ' ' + w.no + '.'); };
    grid.appendChild(b);
  }
  const nums = document.createElement('div'); nums.className = 'nums';
  nums.innerHTML = '<h3>Tell til ti på thai</h3>' + RK.NUMBERS.map((n) => `<button data-n="${n.n}"><b>${n.n}</b><span lang="th">${n.th}</span><i>${n.tr}</i></button>`).join('');
  nums.onclick = (e) => { const b = e.target.closest('button'); if (b) A.say(RK.NUMBERS[b.dataset.n - 1].th, 'th'); };
  grid.appendChild(nums);
  A.say(RK.LINES.book);
}

/* ---------- oppstart ---------- */
function home() { G.running++; clearTasks(); A.stop(); $('#card').hidden = true; $('#bignum').hidden = true; $('#bar').hidden = true; G.waitNext = null; menu(); }
function boot() {
  $('#defs').innerHTML = `<defs>${RK.BG_DEFS()}</defs>`;
  // Figurene klippes ved kanten av selve scenen (0–1600), så de kan gå inn og ut av bildet også på brede skjermer.
  $('#stage').innerHTML = `<defs><clipPath id="sceneClip"><rect x="0" y="-2000" width="1600" height="2880"/></clipPath></defs><g id="bg"></g><g id="actors" clip-path="url(#sceneClip)"></g><g id="fx"></g>`;
  $('#stage').setAttribute('preserveAspectRatio', 'xMidYMin meet');
  addEventListener('resize', () => { tbMax = { land: 0, port: 0 }; fit(); });
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe($('#textbox'));
  $('#startBtn').onclick = () => { A.init(); A.sfx.tap(); menu(true); };
  $('#next').onclick = () => { nextPressed(); };
  $('#homeBtn').onclick = () => { A.sfx.tap(); home(); };
  $('#quizHome').onclick = () => { A.sfx.tap(); home(); };
  $('#bookHome').onclick = () => { A.sfx.tap(); home(); };
  $('#bookBtn').onclick = () => { A.sfx.tap(); book(); };
  $('#replay').onclick = () => { const s = G.part && G.part.scenes[G.sceneIdx] && G.part.scenes[G.sceneIdx].steps[G.stepIdx]; if (s) A.say(s.n || s.say); };
  const mute = () => { A.setMuted(!A.muted); for (const b of document.querySelectorAll('.muteBtn')) b.textContent = A.muted ? '🔇' : '🔊'; };
  for (const b of document.querySelectorAll('.muteBtn')) b.onclick = mute;
  for (const b of document.querySelectorAll('.thaiBtn')) b.onclick = () => { save.cards = !cardsOn(); store(); A.sfx.tap(); showCards(); };
  showCards();
  document.addEventListener('pointerdown', () => A.init(), { once: true });
  titleScreen();
}
G.menu = menu; G.book = book; G.startPart = startPart; G.startQuiz = startQuiz; G.home = home; G.save = () => save;
boot();
})();
