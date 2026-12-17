'use strict';
/* Klossebyggeren – selve spillet: forsiden, fri bygging, byggeboka, knappene, trykk og dra, og lagring. */
(function () {
const I = KB.iso, A = KB.audio, N = KB.N;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const NAMES = { tarn: 'Tårn', and: 'And', tre: 'Tre', bil: 'Bil', rakett: 'Rakett', robot: 'Robot', hus: 'Hus', borg: 'Borg' };

// ---------- Lagring ----------
const KEY = 'klossebyggeren_v1';
function load() {
  const s = { muted: false, builds: [], done: {}, prog: null, seq: 1 };
  try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && Array.isArray(q.builds)) Object.assign(s, q); } catch (e) { /* ingen lagring */ }
  return s;
}
const S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* privat modus */ } }

// ---------- Tegninger på knappene ----------
const svg = (body, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="#2b2140" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '>' + body + '</svg>';
const ICON = {
  home: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10" fill="#FFD23F"/><path d="M10 19.5v-5h4v5" fill="#E2352E"/>'),
  undo: svg('<path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h10a6 6 0 0 1 0 12h-3"/>'),
  viewL: svg('<path d="M12 8 4 11.5l8 3.5 8-3.5z" fill="#5BD17A"/><path d="M20 17c-2 2.2-5 3.2-8 3.2-2.2 0-4.300-.5-6-1.500"/><path d="M5 21.500l.8-3 3 .7"/>'),
  viewR: svg('<path d="M12 8 4 11.5l8 3.5 8-3.5z" fill="#5BD17A"/><path d="M4 17c2 2.2 5 3.2 8 3.2 2.2 0 4.300-.5 6-1.500"/><path d="M19 21.500l-.8-3-3 .7"/>'),
  rot: svg('<path d="M20 12a8 8 0 1 1-2.6-5.900" stroke="#1763B8" stroke-width="3"/><path d="M18.500 2.500v4.500H14" stroke="#1763B8" stroke-width="3"/><rect x="8" y="9.500" width="8" height="5" rx="1" fill="#E2352E"/>'),
  erase: svg('<path d="m14 4 6.500 6.500-8.500 8.500H7l-3.500-3.500z" fill="#EE7BB0"/><path d="m9 9 6.500 6.500"/><path d="M12 19h8.500"/>'),
  paint: svg('<path d="M4 4h12v6H4z" fill="#58B5E6"/><path d="M16 7h4v6h-8v3"/><rect x="10.500" y="16" width="3" height="5.500" rx="1" fill="#F58220"/>'),
  trash: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13" fill="#D9E9F5"/><path d="M10 11v5.500M14 11v5.500"/>'),
  plus: svg('<path d="M12 4v16M4 12h16" stroke="#fff" stroke-width="4"/>'),
  more: svg('<path d="M4 12h14"/><path d="m12 5 7 7-7 7"/>', 'stroke-width="3.2"'),
  on: svg('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="#FFD23F"/><path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),
  off: svg('<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z" fill="#D9E9F5"/><path d="m16.500 9.500 5 5M21.500 9.500l-5 5"/>'),
  star: '<svg viewBox="0 0 24 24"><path d="m12 2 3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z" fill="#FFD23F" stroke="#E79A00" stroke-width="1.4" stroke-linejoin="round"/></svg>'
};
for (const [id, ic] of [['bHome', 'home'], ['bUndo', 'undo'], ['bViewL', 'viewL'], ['bViewR', 'viewR'], ['bRot', 'rot'], ['bErase', 'erase'], ['bPaint', 'paint'], ['bClear', 'trash'], ['bWinHome', 'home'], ['bWinMore', 'more']]) $(id).innerHTML = ICON[ic];
$('winStar').innerHTML = ICON.star;

// ---------- Lerret ----------
const scene = $('scene'), fx = $('fx'), sc = scene.getContext('2d'), fc = fx.getContext('2d');
let W = 0, Hh = 0, DPR = 1;
const cam = { ox: 0, oy: 0, TW: 10, fit: 10 };
const G = { mode: null, world: new I.World(), v: 0, tool: 'build', piece: 'b2x4', color: 'red', rot: 0, cat: 'brick', undo: [], ghost: null, dirty: true, items: [], V: null, build: null, model: null, step: 0, left: [], sel: null, tray: [] };

function area() {
  const top = $('top').getBoundingClientRect().bottom || 60, ph = $('panel').offsetHeight || 150;
  document.documentElement.style.setProperty('--panel', ph + 'px');
  return { top, bottom: Hh - ph };
}
function fit() {
  const a = area(), h = a.bottom - a.top;
  cam.fit = Math.max(4, Math.min(W / (2 * N + 2), h / (N + 6)));
  cam.TW = cam.fit * (W < Hh * 0.7 ? 1.3 : 1); cam.ox = W / 2; cam.oy = a.top + h / 2 + 2.5 * cam.TW - N * cam.TW / 2;
  if (G.mode === 'book') {            // i byggeboka: gå nærmere, så modellen fyller skjermen
    const V0 = I.makeView(G.v, 0, 0, 1); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of G.model.bricks) { const o = I.outline(V0, { t: q[0], x: q[2], y: q[3], z: q[4], r: q[5] }); for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } }
    cam.TW = clamp(Math.min(W * 0.62 / (x1 - x0), h * 0.7 / (y1 - y0)), cam.fit, cam.fit * 3.2);
    cam.ox = W / 2 - (x0 + x1) / 2 * cam.TW; cam.oy = a.top + h / 2 - (y0 + y1) / 2 * cam.TW;
  }
  G.dirty = true;
}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; Hh = window.innerHeight;
  for (const cv of [scene, fx]) { cv.width = Math.round(W * DPR); cv.height = Math.round(Hh * DPR); }
  if (G.mode) fit();
}
window.addEventListener('resize', resize);

// ---------- Tegn plata ----------
function targetsLeft() { return G.mode === 'book' ? G.left.filter((t) => !t.done) : []; }
function draw() {
  const V = I.makeView(G.v, cam.ox, cam.oy, cam.TW); V.ground = true;
  sc.setTransform(DPR, 0, 0, DPR, 0, 0); sc.clearRect(0, 0, W, Hh);
  const ghosts = targetsLeft().map((t) => ({ b: t.b, alpha: 0.6, target: t }));
  if (G.ghost) ghosts.push({ b: G.ghost.b, alpha: 0.62, bad: !G.ghost.ok });
  G.items = I.render(sc, G.world, V, ghosts); G.V = V; G.dirty = false;
}

// ---------- Glitter, ringer og konfetti (tegnes oppå) ----------
let parts = [], fxWasBusy = false, T = 0, last = performance.now();
const CONF = ['#E2352E', '#FFD23F', '#3BB273', '#2F6FD0', '#FF8A2A', '#C16BD8'];
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(60, 220); parts.push({ t: 'bit', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 500, age: 0, life: rnd(0.35, 0.7), size: rnd(4, 9), col, rot: rnd(0, 6), vr: rnd(-9, 9) }); } }
function ring(x, y) { parts.push({ t: 'ring', x, y, age: 0, life: 0.35, vx: 0, vy: 0, g: 0 }); }
function confetti(n) { for (let i = 0; i < n; i++) parts.push({ t: 'bit', x: rnd(0, W), y: rnd(-Hh * 0.4, 0), vx: rnd(-40, 40), vy: rnd(80, 260), g: 120, age: 0, life: rnd(2, 3.4), size: rnd(9, 16), col: CONF[i % CONF.length], rot: rnd(0, 6), vr: rnd(-8, 8) }); }
function flash(b, col) { parts.push({ t: 'flash', b, col, age: 0, life: 0.45, vx: 0, vy: 0, g: 0 }); }
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  if (G.mode) {
    // klosser som nettopp er satt, faller det siste stykket
    for (const b of G.world.bricks.values()) if (b.dz) { b.dz = Math.max(0, b.dz - dt * 30); G.dirty = true; }
    if (G.dirty) draw();
    const tl = targetsLeft(), busy = parts.length > 0 || tl.length > 0;
    if (busy || fxWasBusy) {
      fc.setTransform(DPR, 0, 0, DPR, 0, 0); fc.clearRect(0, 0, W, Hh);
      if (tl.length && G.V) {
        fc.lineJoin = 'round'; fc.lineWidth = 3 + 1.5 * Math.sin(T * 6);
        fc.strokeStyle = 'rgba(255,255,255,' + (0.65 + 0.35 * Math.sin(T * 6)) + ')';
        for (const t of tl) { const o = I.outline(G.V, t.b); fc.beginPath(); fc.moveTo(o[0], o[1]); for (let i = 2; i < o.length; i += 2) fc.lineTo(o[i], o[i + 1]); fc.closePath(); fc.stroke(); }
      }
      for (const p of parts) {
        p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const k = p.age / p.life;
        fc.save(); fc.globalAlpha = clamp(k > 0.7 ? (1 - k) / 0.3 : 1, 0, 1);
        if (p.t === 'bit') { p.rot += p.vr * dt; fc.translate(p.x, p.y); fc.rotate(p.rot); fc.fillStyle = p.col; fc.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5); }
        else if (p.t === 'ring') { fc.globalAlpha = clamp(1 - k, 0, 1); fc.strokeStyle = '#fff'; fc.lineWidth = 4 * (1 - k) + 1; fc.beginPath(); fc.ellipse(p.x, p.y, cam.TW * (1 + k * 3), cam.TW * (0.5 + k * 1.5), 0, 0, 6.29); fc.stroke(); }
        else if (p.t === 'flash' && G.V) { const o = I.outline(G.V, p.b); fc.globalAlpha = clamp(1 - k, 0, 1) * 0.6; fc.fillStyle = p.col; fc.beginPath(); fc.moveTo(o[0] + Math.sin(T * 50) * 4, o[1]); for (let i = 2; i < o.length; i += 2) fc.lineTo(o[i] + Math.sin(T * 50) * 4, o[i + 1]); fc.fill(); }
        fc.restore();
      }
      parts = parts.filter((p) => p.age < p.life);
    }
    fxWasBusy = busy;
  }
  requestAnimationFrame(frame);
}
const center = (b) => { const o = I.outline(G.V, b); let x = 0, y = 0; for (let i = 0; i < o.length; i += 2) { x += o[i]; y += o[i + 1]; } return [x / 6, y / 6]; };

// ---------- Forsiden ----------
const THUMB = 220;
function card(cls, inner) { const d = document.createElement('button'); d.className = 'card ' + cls; if (inner) d.innerHTML = inner; return d; }
function showHome() {
  saveBuild();
  G.mode = null; A.stopVoice();
  document.body.className = 'title'; $('hud').hidden = true; $('win').hidden = true;
  $('bMute').innerHTML = S.muted ? ICON.off : ICON.on;
  const slots = $('slots'); slots.textContent = '';
  const nw = card('new', ICON.plus); nw.id = 'newBuild'; nw.setAttribute('aria-label', 'Nytt byggverk'); nw.onclick = () => startFree(null); slots.appendChild(nw);
  for (const b of [...S.builds].sort((a, q) => q.t - a.t)) {
    const c = card('build'); c.dataset.id = b.id;
    c.appendChild(I.thumb(b.bricks, THUMB, { pad: 0.12, maxTW: THUMB * 2 / 14 }));
    const del = document.createElement('span'); del.className = 'del'; del.innerHTML = ICON.trash;
    del.onclick = (e) => {
      e.stopPropagation();
      if (!del.classList.contains('armed')) { del.classList.add('armed'); A.sfx.tap(); setTimeout(() => del.classList.remove('armed'), 2500); return; }
      S.builds = S.builds.filter((q) => q.id !== b.id); save(); A.sfx.sweep(); showHome();
    };
    c.appendChild(del);
    c.onclick = () => startFree(b);
    slots.appendChild(c);
  }
  const models = $('models'); models.textContent = '';
  for (const m of KB.MODELS) {
    const c = card('model'); c.dataset.id = m.id;
    c.appendChild(I.thumb(m.bricks, THUMB, { pad: 0.14 }));
    c.insertAdjacentHTML('beforeend', '<span class="name">' + NAMES[m.id] + '<small>' + m.bricks.length + '</small></span>' + (S.done[m.id] ? '<span class="star">' + ICON.star + '</span>' : ''));
    c.onclick = () => startBook(m);
    models.appendChild(c);
  }
}
let greeted = false;
$('home').addEventListener('pointerdown', () => { A.init(); if (!greeted) { greeted = true; setTimeout(() => { if (!G.mode) A.say('hello'); }, 700); } }, true);     // venter litt, så taleklippene rekker å lastes
$('bMute').onclick = () => { S.muted = !S.muted; A.setMuted(S.muted); save(); $('bMute').innerHTML = S.muted ? ICON.off : ICON.on; if (!S.muted) A.sfx.tap(); };

// ---------- Start bygging ----------
function enter(mode) {
  G.mode = mode; G.v = 0; G.tool = 'build'; G.undo = []; G.ghost = null; parts = [];
  document.body.className = mode === 'book' ? 'book' : '';
  $('hud').hidden = false; $('win').hidden = true;
  buildPalette(); syncTools();
  resize(); fit();
}
function startFree(b, quiet) {
  A.init(); A.sfx.tap();
  G.build = b || { id: S.seq++, bricks: [], t: 0 };
  G.world.load(G.build.bricks);
  enter('free');
  if (!quiet) A.say(b ? 'free_more' : 'free_intro');
}
let saveTimer = 0;
function saveBuild() {
  clearTimeout(saveTimer);
  if (G.mode !== 'free' || !G.build) return;
  G.build.bricks = G.world.toJSON(); G.build.t = Date.now();
  S.builds = S.builds.filter((q) => q.id !== G.build.id);
  if (G.build.bricks.length) S.builds.push(G.build);
  save();
}
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveBuild, 600); };

// ---------- Paletten: farger, grupper og klosser ----------
function pieceBtn(t, c, n) {
  const b = document.createElement('button'), size = 64;
  b.appendChild(I.thumb([[t, c, 0, 0, 0, 0]], size, { pad: 0.06, maxTW: size * Math.min(window.devicePixelRatio || 1, 2) / 7.5 }));
  b.dataset.t = t; b.dataset.c = c;
  if (n != null) b.insertAdjacentHTML('beforeend', '<span class="n">' + n + '</span>');
  return b;
}
const TABPIECE = { brick: 'b2x4', plate: 'p2x4', roof: 's2', special: 'fig' };
function buildPalette() {
  const pieces = $('pieces'); pieces.textContent = '';
  if (G.mode === 'book') {
    pieces.classList.remove('pulse');
    for (const q of G.tray) {
      const b = pieceBtn(q.t, q.c, q.n);
      b.classList.toggle('on', !!G.sel && G.sel.t === q.t && G.sel.c === q.c); b.classList.toggle('zero', q.n === 0);
      b.onclick = () => { A.init(); if (q.n === 0) return; G.sel = { t: q.t, c: q.c }; A.sfx.tap(); buildPalette(); };
      pieces.appendChild(b);
    }
    return;
  }
  const colors = $('colors'); colors.textContent = '';
  for (const col of KB.COLORS) {
    const b = document.createElement('button'); b.dataset.c = col.id;
    b.style.background = col.a ? 'linear-gradient(135deg, rgba(255,255,255,.85) 15%, ' + col.hex + ' 60%)' : col.hex;
    b.classList.toggle('on', col.id === G.color);
    b.onclick = () => { A.init(); G.color = col.id; A.sfx.tap(); buildPalette(); };
    colors.appendChild(b);
  }
  const tabs = $('tabs'); tabs.textContent = '';
  for (const cat of KB.CATS) {
    const b = document.createElement('button'); b.dataset.cat = cat;
    b.appendChild(I.thumb([[TABPIECE[cat], cat === 'special' ? 'red' : 'sky', 0, 0, 0, 0]], 48, { pad: 0.08 }));
    b.classList.toggle('on', cat === G.cat);
    b.onclick = () => { A.init(); G.cat = cat; A.sfx.tap(); buildPalette(); pieces.scrollLeft = 0; };
    tabs.appendChild(b);
  }
  for (const p of KB.PIECES) {
    if (p.cat !== G.cat) continue;
    const b = pieceBtn(p.id, G.color);
    b.classList.toggle('on', p.id === G.piece && G.tool === 'build');
    b.onclick = () => { A.init(); G.piece = p.id; G.tool = 'build'; A.sfx.tap(); buildPalette(); syncTools(); };
    pieces.appendChild(b);
  }
}
function syncTools() {
  $('bErase').classList.toggle('on', G.tool === 'erase'); $('bPaint').classList.toggle('on', G.tool === 'paint');
  $('bRot').classList.toggle('dim', G.tool !== 'build'); $('bUndo').classList.toggle('dim', !G.undo.length);
}
function setTool(t) {
  A.init(); G.tool = G.tool === t ? 'build' : t; G.ghost = null; G.dirty = true; A.sfx.tap();
  if (G.tool === 'erase') A.say('t_erase'); else if (G.tool === 'paint') A.say('t_paint');
  buildPalette(); syncTools();
}
$('bErase').onclick = () => setTool('erase');
$('bPaint').onclick = () => setTool('paint');
$('bRot').onclick = () => { A.init(); G.rot = (G.rot + 1) % 4; G.tool = 'build'; A.sfx.turn(); syncTools(); buildPalette(); G.dirty = true; hintRot(); };
function hintRot() {
  // vis den snudde klossen et øyeblikk midt på plata, så man ser hva som skjedde
  const r = G.world.rest(G.piece, G.rot, N >> 1, N >> 1, KB.H);
  G.ghost = { b: { t: G.piece, c: G.color, x: r.x, y: r.y, z: r.z, r: G.rot }, ok: r.ok, hint: true }; G.dirty = true;
  clearTimeout(hintRot.t); hintRot.t = setTimeout(() => { if (G.ghost && G.ghost.hint) { G.ghost = null; G.dirty = true; } }, 900);
}
function turnView(d) { A.init(); G.v = (G.v + d + 4) % 4; G.ghost = null; G.dirty = true; A.sfx.turn(); }
$('bViewL').onclick = () => turnView(1);
$('bViewR').onclick = () => turnView(-1);
$('bHome').onclick = () => { A.init(); A.sfx.tap(); showHome(); };
$('bWinHome').onclick = () => { A.sfx.tap(); showHome(); };
$('bWinMore').onclick = () => { const b = { id: S.seq++, bricks: G.world.toJSON(), t: Date.now() }; S.builds.push(b); save(); startFree(b, true); };
$('bClear').onclick = () => {
  A.init();
  const el = $('bClear');
  if (!G.world.bricks.size) { A.sfx.nope(); return; }
  if (!el.classList.contains('armed')) { el.classList.add('armed'); A.sfx.tap(); A.say('t_clear'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('armed'), 3000); return; }
  el.classList.remove('armed');
  G.undo.push({ a: 'clear', bricks: G.world.toJSON() }); G.world.clear(); G.dirty = true; A.sfx.sweep(); A.say('cleared'); syncTools(); saveSoon();
};
$('bUndo').onclick = () => {
  A.init();
  const u = G.undo.pop(); if (!u) { A.sfx.nope(); return; }
  if (u.a === 'add') G.world.remove(u.b.id);
  else if (u.a === 'del') { if (G.world.fits(u.b)) G.world.add(u.b); }
  else if (u.a === 'paint') G.world.recolor(u.id, u.from);
  else if (u.a === 'clear') G.world.load(u.bricks);
  G.dirty = true; A.sfx.pop(); syncTools(); saveSoon();
};

// ---------- Fri bygging ----------
function moveGhost(x, y) {
  const hit = I.pick(G.V, G.items, x, y);
  if (!hit) { if (G.ghost) { G.ghost = null; G.dirty = true; } return; }
  const a = I.aim(G.V, hit), r = G.world.rest(G.piece, G.rot, a.x, a.y, a.zr);
  const g = G.ghost;
  if (g && !g.hint && g.b.x === r.x && g.b.y === r.y && g.b.z === r.z && g.ok === r.ok) return;
  G.ghost = { b: { t: G.piece, c: G.color, x: r.x, y: r.y, z: r.z, r: G.rot }, ok: r.ok }; G.dirty = true;
}
let lastSaid = 0;
const sayRare = (k) => { if (T - lastSaid > 6) { lastSaid = T; A.say(k); } };
function placeGhost() {
  const g = G.ghost; G.ghost = null; G.dirty = true;
  if (!g) return;
  if (!g.ok) { A.sfx.nope(); sayRare('too_high'); return; }
  const b = G.world.add(Object.assign({}, g.b, { dz: 2.2 }));
  G.undo.push({ a: 'add', b }); if (G.undo.length > 200) G.undo.shift();
  A.sfx.click(); const c = center(b); ring(c[0], c[1]);
  syncTools(); saveSoon();
}
function useTool(x, y) {
  const hit = I.pick(G.V, G.items, x, y);
  if (!hit || !hit.b) return;
  const b = hit.b, c = center(b);
  if (G.tool === 'erase') {
    G.world.remove(b.id); G.undo.push({ a: 'del', b }); A.sfx.pop(); burst(c[0], c[1], I.COLOR[b.c].hex, 10);
  } else {
    if (b.c === G.color) return;
    G.undo.push({ a: 'paint', id: b.id, from: b.c }); G.world.recolor(b.id, G.color); A.sfx.paint(); burst(c[0], c[1], I.COLOR[G.color].hex, 8);
  }
  G.dirty = true; syncTools(); saveSoon();
}

// ---------- Byggeboka ----------
function startBook(m) {
  A.init(); A.sfx.tap();
  G.model = m; G.build = null; G.world.clear(); G.sel = null;
  let n = S.prog && S.prog.id === m.id ? Math.min(S.prog.n, m.steps.length - 1) : 0;
  for (let i = 0; i < n; i++) for (const a of m.steps[i]) G.world.add({ t: a[0], c: a[1], x: a[2], y: a[3], z: a[4], r: a[5] });
  G.step = n; setStep();
  enter('book');
  A.say(['m_' + m.id, 'book_how']);
}
function setStep() {
  const st = G.model.steps[G.step];
  G.left = st.map((a) => ({ b: { t: a[0], c: a[1], x: a[2], y: a[3], z: a[4], r: a[5] }, done: false }));
  // brettet nederst: klossene steget trenger, og et par som ikke passer
  const tray = [];
  for (const t of G.left) { const q = tray.find((e) => e.t === t.b.t && e.c === t.b.c); if (q) q.n++; else tray.push({ t: t.b.t, c: t.b.c, n: 1 }); }
  const need = tray.slice(), seed = G.step * 7 + G.model.bricks.length;
  const has = (t, c) => tray.some((e) => e.t === t && e.c === c);
  const f = need[seed % need.length], P = I.PIECE[f.t];
  const same = KB.PIECES.filter((p) => p.cat === P.cat && p.id !== f.t && p.h === P.h && Math.abs(p.w * p.d - P.w * P.d) <= 4 && p.kind === P.kind);
  if (same.length) { const o = same[seed % same.length]; if (!has(o.id, f.c)) tray.push({ t: o.id, c: f.c, n: 0, fake: true }); }
  const cols = KB.COLORS.filter((c) => !c.a && c.id !== f.c), oc = cols[(seed * 3) % cols.length].id;
  if (!has(f.t, oc)) tray.push({ t: f.t, c: oc, n: 0, fake: true });
  // bland, men likt hver gang
  G.tray = tray.map((e, i) => ({ e, k: (i * 37 + seed * 11) % 17 })).sort((a, b) => a.k - b.k).map((q) => q.e);
  for (const e of G.tray) if (e.fake) { e.n = null; }
  G.sel = need.length === 1 && G.sel && G.sel.t === need[0].t && G.sel.c === need[0].c ? G.sel : null;
  const tot = G.model.steps.length;
  $('stepTxt').textContent = (G.step + 1) + ' / ' + tot; $('bar').firstElementChild.style.width = (G.step / tot * 100) + '%';
  G.dirty = true;
  if (G.mode === 'book') buildPalette();
}
let wrongs = 0;
// Hvilken lysende kloss mener fingeren? De er gjennomsiktige og kan ligge bak hverandre, så vi tar den som passer med
// klossen som er valgt, hvis den er der. Treffer fingeren like utenfor, teller det også.
function bookTarget(x, y) {
  let list = I.pickGhosts(G.V, G.items, x, y).filter((g) => g.target);
  for (let i = 0; i < 8 && !list.length; i++) list = I.pickGhosts(G.V, G.items, x + Math.cos(i * 0.785) * 14, y + Math.sin(i * 0.785) * 14).filter((g) => g.target);
  if (!list.length) return null;
  const fit = G.sel && list.find((g) => g.target.b.t === G.sel.t && g.target.b.c === G.sel.c);
  return (fit || list[0]).target;
}
function bookTap(x, y) {
  const t = bookTarget(x, y);
  if (!t) return;
  if (!G.sel) { A.sfx.nope(); sayRare('book_pick'); const p = $('pieces'); p.classList.remove('pulse'); void p.offsetWidth; p.classList.add('pulse'); return; }
  if (G.sel.t !== t.b.t || G.sel.c !== t.b.c) { A.sfx.nope(); flash(t.b, '#FF3B30'); if (++wrongs % 2 === 1) sayRare('book_wrong'); return; }
  t.done = true;
  const b = G.world.add(Object.assign({}, t.b, { dz: 2.2 }));
  A.sfx.click(); const c = center(b); ring(c[0], c[1]);
  const q = G.tray.find((e) => e.t === t.b.t && e.c === t.b.c); q.n--;
  if (q.n === 0) G.sel = null;
  G.dirty = true;
  if (G.left.every((e) => e.done)) nextStep(); else buildPalette();
}
function nextStep() {
  const m = G.model;
  G.step++;
  if (G.step >= m.steps.length) return win();
  S.prog = { id: m.id, n: G.step }; save();
  A.sfx.step(); burst(W / 2, $('top').getBoundingClientRect().bottom + 10, '#5BD17A', 12);
  if (G.step === Math.ceil(m.steps.length / 2) && m.steps.length >= 6) A.say('half'); else A.say('good_' + (1 + (G.step % 4)));
  setStep();
}
function win() {
  const m = G.model;
  S.done[m.id] = true; S.prog = null; save();
  G.left = []; G.tray = []; buildPalette(); G.dirty = true;
  $('bar').firstElementChild.style.width = '100%';
  A.sfx.fanfare(); confetti(120); A.say('done');
  setTimeout(() => { if (G.mode === 'book' && G.model === m) $('win').hidden = false; }, 1500);
}

// ---------- Trykk og dra på plata ----------
const ptrs = new Map();
let gest = null;       // { kind: 'ghost' | 'pan' | 'tap' | 'pinch', ... }
function zoomAt(x, y, f) {
  const tw = clamp(cam.TW * f, cam.fit * 0.6, cam.fit * 5), k = tw / cam.TW;
  cam.ox = x - (x - cam.ox) * k; cam.oy = y - (y - cam.oy) * k; cam.TW = tw; keepInside(); G.dirty = true;
}
function keepInside() {
  // midten av plata skal aldri forsvinne ut av skjermen
  const a = area(), cy = cam.oy + N * cam.TW / 2;
  cam.ox = clamp(cam.ox, 20, W - 20); cam.oy += clamp(cy, a.top, a.bottom) - cy;
}
fx.addEventListener('pointerdown', (e) => {
  if (!G.mode) return;
  A.init();
  try { fx.setPointerCapture(e.pointerId); } catch (er) { /* */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    if (G.ghost) { G.ghost = null; G.dirty = true; }
    gest = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    return;
  }
  if (ptrs.size > 2) return;
  const x = e.clientX, y = e.clientY;
  gest = { kind: 'tap', sx: x, sy: y, x, y, moved: false };
  if (G.mode === 'free' && G.tool === 'build' && I.pick(G.V, G.items, x, y)) { gest.kind = 'ghost'; moveGhost(x, y); }
});
fx.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p || !gest) return;
  p.x = e.clientX; p.y = e.clientY;
  if (gest.kind === 'pinch') {
    if (ptrs.size < 2) return;
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    cam.ox += cx - gest.cx; cam.oy += cy - gest.cy; zoomAt(cx, cy, d / gest.d);
    gest.d = d; gest.cx = cx; gest.cy = cy;
    return;
  }
  if (Math.hypot(p.x - gest.sx, p.y - gest.sy) > 10) gest.moved = true;
  if (gest.kind === 'ghost') moveGhost(p.x, p.y);
  else if (gest.moved) { gest.kind = 'pan'; cam.ox += p.x - gest.x; cam.oy += p.y - gest.y; keepInside(); G.dirty = true; }
  gest.x = p.x; gest.y = p.y;
});
function end(e, cancel) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  const g = gest;
  if (!g) return;
  if (g.kind === 'pinch') { if (ptrs.size === 0) gest = null; return; }
  gest = null;
  if (cancel) { G.ghost = null; G.dirty = true; return; }
  if (g.kind === 'ghost') { moveGhost(e.clientX, e.clientY); placeGhost(); }
  else if (g.kind === 'tap' && !g.moved) { if (G.mode === 'book') bookTap(e.clientX, e.clientY); else if (G.tool !== 'build') useTool(e.clientX, e.clientY); }
}
fx.addEventListener('pointerup', (e) => end(e, false));
fx.addEventListener('pointercancel', (e) => end(e, true));
fx.addEventListener('wheel', (e) => { if (G.mode) { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12); } }, { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => { if (G.mode !== 'free') return; if (e.key === 'r') $('bRot').click(); else if (e.key === 'z') $('bUndo').click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.stopVoice(); saveBuild(); } });
window.addEventListener('pagehide', saveBuild);

// ---------- Start ----------
A.setMuted(!!S.muted);
resize(); showHome();
requestAnimationFrame((n) => { last = n; frame(n); });

// For testene: hvor på skjermen ligger midten av toppen på en rute?
KB.app = {
  G, S, cam, showHome, startFree, startBook, bookTarget,
  at(x, y, z) { const q = I.w2v(G.V.v, x, y); return { x: G.V.ox + (q[0] - q[1]) * G.V.TW, y: G.V.oy + (q[0] + q[1] + 1) * G.V.TH - z * G.V.PH }; },
  center(b) { const c = center(b); return { x: c[0], y: c[1] }; }
};
})();
