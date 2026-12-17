'use strict';
/* Tegnestua – «Levende tegning»: barnet tegner noe, og tegningen begynner å fly, gå eller svømme
   i en liten verden med himmel, land og hav. Tegningene lagres på enheten og er der neste gang. */
(function () {
const KEY = 'tegnestua-levende-v1', MAX_PER_ZONE = 6, TAU = Math.PI * 2;
const ZONES = {
  sky: { icon: '🐦', hint: '🐦 ✈️ 🦋', bg: '#e3f4ff', lane: [0.07, 0.34], speed: [0.05, 0.09] },
  land: { icon: '🚗', hint: '🚗 🐶 🦖', bg: '#e9f7dc', lane: [0.6, 0.67], speed: [0.035, 0.065] },
  sea: { icon: '🐟', hint: '🐟 🐙 ⛵', bg: '#d5eefc', lane: [0.79, 0.92], speed: [0.03, 0.055] }
};
const padTool = { color: '#F4433A', size: 1, kind: 'pen', stamp: '⭐' };
let stage = null, cv = null, c = null, raf = 0, W = 0, H = 0, dpr = 1, last = 0;
let creatures = [], parts = [], erasing = false, pad = null, addBtns = [], eraseBtn = null, loaded = false;
const clouds = [0.1, 0.45, 0.8].map((x, i) => ({ x, y: 0.08 + (i % 2) * 0.09, s: 0.8 + i * 0.25 }));
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Lagring ----------
function load() {
  if (loaded) return; loaded = true;
  let list = []; try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* */ }
  for (const d of list) spawn(d, false);
}
function save() {
  const list = creatures.map((k) => ({ id: k.id, zone: k.zone, data: k.data, frac: k.frac }));
  for (;;) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return; }
    catch (e) { if (!list.length) return; list.shift(); }
  }
}
function spawn(d, fresh) {
  const z = ZONES[d.zone]; if (!z) return null;
  const img = new Image(); img.src = d.data;
  const k = { id: d.id, zone: d.zone, data: d.data, frac: d.frac || 0.5, img, x: fresh ? 0.5 : rnd(0.15, 0.85), lane: Math.random(),
    dir: Math.random() < 0.5 ? -1 : 1, face: 1, v: rnd(z.speed[0], z.speed[1]), ph: rnd(0, TAU), born: fresh ? performance.now() : 0, jump: 0, bubble: rnd(1, 4) };
  k.face = k.dir;
  creatures.push(k);
  return k;
}

// ---------- Verdenen ----------
function sizeOf(k) { return Math.max(64, Math.min(200, Math.min(W, H) * 0.21)) * (0.65 + 0.6 * k.frac); }
function place(k, t) {
  const z = ZONES[k.zone], s = sizeOf(k), iw = k.img.naturalWidth || 1, ih = k.img.naturalHeight || 1;
  const w = s * iw / Math.max(iw, ih), h = s * ih / Math.max(iw, ih);
  let y = (z.lane[0] + (z.lane[1] - z.lane[0]) * k.lane) * H, rot = 0, sx = 1;
  if (k.zone === 'sky') { y += Math.sin(t * 1.6 + k.ph) * H * 0.02; rot = Math.sin(t * 1.6 + k.ph + 1.2) * 0.1; }
  else if (k.zone === 'land') { y -= h / 2 + Math.abs(Math.sin(t * 5 + k.ph)) * h * 0.08; rot = Math.sin(t * 5 + k.ph) * 0.04; }
  else { y += Math.sin(t * 1.1 + k.ph) * H * 0.012; rot = Math.sin(t * 2.2 + k.ph) * 0.07; sx = 1 + Math.sin(t * 6 + k.ph) * 0.04; }
  if (k.jump > 0) { const j = 1 - k.jump; y -= Math.sin(j * Math.PI) * s * 0.5; rot += j * TAU * (k.zone === 'land' ? 0 : 1); }
  if (erasing) rot += Math.sin(t * 14 + k.ph) * 0.09;
  return { x: k.x * W, y, w, h, rot, sx };
}

function drawScene(t) {
  const hz = H * 0.5, sea = H * 0.72;
  let g = c.createLinearGradient(0, 0, 0, hz + 40); g.addColorStop(0, '#7ccbff'); g.addColorStop(1, '#dff4ff');
  c.fillStyle = g; c.fillRect(0, 0, W, sea);
  // sol
  const sr = Math.min(W, H) * 0.07, sx = W * 0.86, sy = Math.max(sr * 1.5, H * 0.1);
  c.fillStyle = 'rgba(255,230,120,.5)'; c.beginPath(); c.arc(sx, sy, sr * 1.45 + Math.sin(t * 2) * 3, 0, TAU); c.fill();
  c.fillStyle = '#FFD92E'; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  // skyer som driver
  c.fillStyle = 'rgba(255,255,255,.9)';
  for (const cl of clouds) {
    const x = ((cl.x + t * 0.006 * cl.s) % 1.3 - 0.15) * W, y = cl.y * H, s = Math.min(W, H) * 0.055 * cl.s;
    c.beginPath(); c.arc(x - s, y, s * 0.8, 0, TAU); c.arc(x, y - s * 0.4, s, 0, TAU); c.arc(x + s * 1.1, y, s * 0.85, 0, TAU); c.fill();
    c.fillRect(x - s, y, s * 2.1, s * 0.8 - 1);
  }
  // åser og eng
  c.fillStyle = '#9bdc7a'; c.beginPath(); c.moveTo(0, hz + 10);
  c.quadraticCurveTo(W * 0.25, hz - H * 0.09, W * 0.5, hz + 5); c.quadraticCurveTo(W * 0.78, hz + H * 0.07, W, hz - H * 0.04); c.lineTo(W, sea); c.lineTo(0, sea); c.fill();
  c.fillStyle = '#6fc85a'; c.beginPath(); c.moveTo(0, hz + H * 0.07);
  c.quadraticCurveTo(W * 0.4, hz + H * 0.02, W, hz + H * 0.08); c.lineTo(W, sea + 4); c.lineTo(0, sea + 4); c.fill();
  // en sti å gå på
  c.fillStyle = '#e8cf9a'; c.fillRect(0, H * 0.655, W, H * 0.035);
  // havet med bølger
  g = c.createLinearGradient(0, sea, 0, H); g.addColorStop(0, '#3fb3ea'); g.addColorStop(1, '#1b5fb5');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.lineTo(0, sea);
  const wl = Math.max(60, W / 9);
  for (let x = 0; x <= W + wl; x += wl / 2) c.quadraticCurveTo(x - wl / 4, sea + Math.sin(t * 2 + x * 0.05) * 5 - 7, x, sea + Math.sin(t * 1.3 + x * 0.02) * 3);
  c.lineTo(W, H); c.fill();
  c.fillStyle = '#e9d39b'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.965);
  c.quadraticCurveTo(W * 0.3, H * 0.94, W * 0.6, H * 0.968); c.quadraticCurveTo(W * 0.85, H * 0.985, W, H * 0.955); c.lineTo(W, H); c.fill();
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0), t = now / 1000; last = now;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawScene(t);
  const order = { sky: 0, land: 1, sea: 2 };
  creatures.sort((a, b) => order[a.zone] - order[b.zone] || a.lane - b.lane);
  for (const k of creatures) {
    if (!pad) {
      k.x += k.dir * k.v * dt;
      if (k.x > 0.93) k.dir = -1; else if (k.x < 0.07) k.dir = 1;
      k.face += (k.dir - k.face) * Math.min(1, dt * 7);
      if (k.jump > 0) k.jump = Math.max(0, k.jump - dt * 1.4);
      if (k.zone === 'sea' && (k.bubble -= dt) < 0) { k.bubble = rnd(1.5, 4); const p = place(k, t); parts.push({ x: p.x + k.dir * p.w * 0.4, y: p.y, vx: 0, vy: -30, life: 1.6, r: rnd(3, 7), bubble: true }); }
    }
    if (!k.img.complete || !k.img.naturalWidth) continue;
    const p = place(k, t), age = k.born ? Math.min(1, (now - k.born) / 500) : 1, pop = age < 1 ? 0.2 + age * 0.8 + Math.sin(age * Math.PI) * 0.35 : 1;
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale((Math.abs(k.face) < 0.08 ? 0.08 : k.face) * p.sx * pop, pop);
    c.drawImage(k.img, -p.w / 2, -p.h / 2, p.w, p.h);
    c.restore();
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i]; q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; if (!q.bubble) q.vy += 160 * dt;
    c.globalAlpha = Math.min(1, q.life * 1.5);
    if (q.bubble) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.stroke(); }
    else if (q.text) { c.font = q.r + 'px ' + TS.EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.text, q.x, q.y); }
    else { c.fillStyle = q.col; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
}

function burst(x, y, text) {
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, TAU), v = rnd(60, 200);
    parts.push(text ? { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.9, r: rnd(18, 30), text }
      : { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.7, r: rnd(5, 12), col: '#fff' });
  }
}
function creatureAt(x, y) {
  const t = performance.now() / 1000;
  for (let i = creatures.length - 1; i >= 0; i--) {
    const p = place(creatures[i], t), pad2 = 14;
    if (Math.abs(x - p.x) <= p.w / 2 + pad2 && Math.abs(y - p.y) <= p.h / 2 + pad2) return creatures[i];
  }
  return null;
}
function tap(e) {
  if (e.button || pad) return;
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = creatureAt(x, y);
  if (!k) return;
  const p = place(k, performance.now() / 1000);
  if (erasing) {
    creatures.splice(creatures.indexOf(k), 1); save();
    burst(p.x, p.y); TS.audio.sfx.poof();
    if (!creatures.length) setErasing(false);
  } else {
    k.jump = 1; burst(p.x, p.y, ['❤️', '⭐', '✨'][Math.floor(Math.random() * 3)]); TS.audio.sfx.boing();
  }
}
function setErasing(on) {
  erasing = on;
  if (eraseBtn) eraseBtn.classList.toggle('on', on);
  for (const b of addBtns) b.hidden = on;
}

function placeButtons() {
  const y = { sky: 0.2, land: 0.6, sea: 0.86 };
  for (const b of addBtns) b.style.top = y[b.dataset.zone] * H + 'px';
}
function resize() {
  if (!cv) return;
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  placeButtons();
  if (pad && pad.paper) pad.paper.fit(pad.el);
}

function worldTools() {
  const U = TS.ui;
  eraseBtn = U.btn('🧽', 'Ta bort tegninger', () => {
    if (!creatures.length) { TS.audio.sfx.nope(); return; }
    setErasing(!erasing); TS.audio.sfx.tap();
    if (erasing) TS.audio.say('erase_mode');
  });
  U.setTools([U.btn('🏠', 'Hjem', () => U.home()), eraseBtn]);
  U.showPalette(false);
  resize();
}

// ---------- Tegneblokka ----------
function openPad(zone) {
  const U = TS.ui, A = TS.audio, z = ZONES[zone];
  setErasing(false);
  padTool.kind = 'pen';
  const B = {};
  const refresh = () => {
    B.pen.classList.toggle('on', padTool.kind === 'pen'); B.eraser.classList.toggle('on', padTool.kind === 'eraser');
    for (let i = 0; i < 3; i++) B['s' + i].classList.toggle('on', padTool.size === i);
  };
  const list = [U.btn('⬅️', 'Tilbake uten å lagre', () => { A.sfx.tap(); closePad(); })];
  B.pen = U.btn('🖌️', 'Pensel', () => { padTool.kind = 'pen'; A.sfx.tap(); refresh(); });
  B.eraser = U.btn('🧽', 'Viskelær', () => { padTool.kind = 'eraser'; A.sfx.tap(); refresh(); });
  list.push(B.pen, B.eraser);
  ['Tynn', 'Middels', 'Tykk'].forEach((label, i) => {
    B['s' + i] = U.btn('', label, () => { padTool.size = i; A.sfx.tap(); refresh(); });
    B['s' + i].innerHTML = '<i class="dot d' + i + '"></i>';
    list.push(B['s' + i]);
  });
  list.push(U.btn('↩️', 'Angre', () => { if (pad.paper.undo()) A.sfx.undo(); else A.sfx.nope(); }));
  list.push(U.btn('✅', 'Ferdig – gjør tegningen levende', () => finishPad(), 'save'));

  const el = document.createElement('div'); el.className = 'pad'; el.dataset.zone = zone;
  stage.appendChild(el);
  pad = { zone, el, paper: null, refresh };
  U.setTools(list); U.showPalette(true);
  resize();
  const s = TS.Paper.sizeFor(el.clientWidth, el.clientHeight, 1.0e6);
  const hint = document.createElement('div'); hint.className = 'padhint'; hint.textContent = z.hint;
  pad.paper = new TS.Paper({ w: s.w, h: s.h, bg: z.bg, tool: padTool, onStroke: () => hint.remove() });
  pad.paper.el.appendChild(hint);
  el.appendChild(pad.paper.el); pad.paper.fit(el);
  for (const b of addBtns) b.hidden = true;
  refresh();
  A.say('draw_' + zone);
}
function closePad() {
  if (!pad) return;
  pad.paper.destroy(); pad.el.remove(); pad = null;
  for (const b of addBtns) b.hidden = false;
  worldTools();
}
function finishPad() {
  const A = TS.audio, cut = pad.paper.cutout(260);
  if (!cut) { A.sfx.nope(); A.say('empty'); return; }
  const zone = pad.zone;
  const d = { id: Date.now().toString(36), zone, data: cut.canvas.toDataURL('image/png'), frac: Math.min(1, cut.frac) };
  closePad();
  // Det er plass til noen få i hver del av verdenen. Den eldste gir plass til den nye.
  const same = creatures.filter((k) => k.zone === zone);
  if (same.length >= MAX_PER_ZONE) creatures.splice(creatures.indexOf(same[0]), 1);
  const k = spawn(d, true); save();
  A.sfx.sparkle(); A.sfx.star(); A.say('alive');
  setTimeout(() => { if (cv) { const p = place(k, performance.now() / 1000); burst(p.x, p.y, '✨'); } }, 200);
}

TS.aliveMode = {
  get palette() { return !!pad; },
  get tool() { return pad ? padTool : null; },
  get creatures() { return creatures; },
  get pad() { return pad; },
  openPad, finishPad, KEY,
  enter(s) {
    stage = s; load();
    cv = document.createElement('canvas'); cv.className = 'full';
    c = cv.getContext('2d');
    stage.appendChild(cv);
    cv.addEventListener('pointerdown', tap);
    addBtns = Object.keys(ZONES).map((zone) => {
      const b = document.createElement('button');
      b.className = 'add'; b.dataset.zone = zone; b.setAttribute('aria-label', TS.PHRASES['draw_' + zone]);
      b.innerHTML = '<span>' + ZONES[zone].icon + '</span><i>+</i>';
      b.addEventListener('click', () => { TS.audio.sfx.pop(); openPad(zone); });
      stage.appendChild(b);
      return b;
    });
    erasing = false;
    worldTools();
    last = performance.now();
    raf = requestAnimationFrame(frame);
    TS.audio.say('mode_levende');
  },
  leave() {
    cancelAnimationFrame(raf);
    if (pad) { pad.paper.destroy(); pad = null; }
    stage.innerHTML = ''; cv = null; addBtns = []; eraseBtn = null; parts = [];
  },
  resize,
  onColor() { if (pad) { if (padTool.kind === 'eraser') padTool.kind = 'pen'; pad.refresh(); } }
};
})();
