'use strict';
/* Dyregraveren – grav fram bein fra dinosaurer og andre dyr, sett sammen skjelettet og fyll dyreparken.
   Parken har innhegninger med gjerder mellom. Rovdyr jager planteetere og slåss med andre rovdyr, så hvert
   rovdyr må ha sin egen innhegning. Trykker man på et rovdyr som slåss, vinner det, og taperen hopper over gjerdet. Med 🍖-valget på forsiden kan rovdyrene også spise dyrene de får tak i. */
(function () {
const K = DINO.core, A = DINO.art;
const { c, V, TAU, clamp, lerp, ease, rnd, pick, dist } = K;
const SP = DINO.SPECIES, IDS = DINO.IDS, PARTS = DINO.PARTS;
const KEY = 'dinograveren_v1';
const S = K.load(KEY, { found: [], toldAll: false, toldAnimals: false, zone: {}, pens: 3, eat: false });
// Rekkefølgen man finner dyrene i: annenhver dinosaur og annet dyr, med kattedyrene tidlig.
const ALL = ['trex', 'love', 'triceratops', 'tiger', 'stegosaurus', 'gepard', 'brachiosaurus', 'sebra', 'ankylosaurus', 'leopard', 'velociraptor', 'elefant',
  'parasaurolophus', 'ulv', 'spinosaurus', 'sjiraff', 'gaupe', 'krokodille', 'snoleopard', 'neshorn', 'panter', 'kanin'];
for (const id of IDS.concat(DINO.ANIMAL_IDS)) if (!ALL.includes(id)) ALL.push(id);
S.found = S.found.filter((id) => SP[id]);
const meat = (id) => SP[id].diet !== 'blad';              // rovdyr: kjøttetere og fiskeetere
// Parken får flere innhegninger etter hvert som man finner rovdyr: ett til hvert rovdyr, ett til planteeterne og ett ledig.
// [antall, bortover, nedover] når skjermen ligger; på høykant byttes bortover og nedover.
const GRIDS = [[3, 3, 1], [6, 3, 2], [8, 4, 2], [10, 5, 2], [12, 4, 3], [15, 5, 3]];
function pensNeeded() { const n = S.found.filter(meat).length + 2; return (GRIDS.find((g) => g[0] >= n) || GRIDS[GRIDS.length - 1])[0]; }
const FOOD = { kjott: '🍖', blad: '🌿', fisk: '🐟' };
function voice(id, vol) { if (SP[id].squeak) K.sfx.squeak(); else K.roar(SP[id].pitch, vol); }
const save = () => K.save(KEY, S);

let scene = 'title', st = 0;
let dig = null, build = null, alive = null, park = null, drag = null;
function go(s) { scene = s; st = 0; drag = null; K.setTitle(s === 'title'); }
function nextId() { const left = ALL.filter((id) => !S.found.includes(id)); return left.length ? left[0] : pick(ALL); }
const u = () => Math.min(V.W, V.H);

// ---------- Graving ----------
function startDig(id, keep) {
  id = id || nextId();
  const top = V.safe.top + 76, aw = V.W, ah = V.H - top - V.safe.bottom;
  const cols = aw > ah * 1.5 ? 4 : 2, cw = aw / cols, ch = ah / (4 / cols);
  const order = keep ? keep.map((p) => p.part) : K.shuffle(PARTS.slice());
  const pieces = order.map((part, i) => {
    const pc = A.partCenter(id, part);
    return { part, pc, s: clamp(Math.min(cw, ch) / (pc.r * 2.5), 0.45, 1.5), x: (i % cols + 0.5 + rnd(-0.1, 0.1)) * cw, y: top + (Math.floor(i / cols) + 0.5 + rnd(-0.08, 0.08)) * ch,
      rot: rnd(-0.45, 0.45), found: keep ? keep[i].found : false, ft: 9 };
  });
  const sand = document.createElement('canvas'); sand.width = V.W; sand.height = V.H;
  const sc = sand.getContext('2d');
  sc.fillStyle = '#e8c98a'; sc.fillRect(0, 0, V.W, V.H);
  for (let i = 0; i < V.W * V.H / 900; i++) { sc.fillStyle = pick(['#dcb876', '#f2d9a4', '#d3ad68', '#f6e2b5']); sc.globalAlpha = rnd(0.3, 0.8); sc.beginPath(); sc.arc(rnd(0, V.W), rnd(0, V.H), rnd(1, 4), 0, TAU); sc.fill(); }
  sc.globalAlpha = 0.25; sc.strokeStyle = '#c99d57'; sc.lineWidth = 3;
  for (let y = top + 30; y < V.H; y += 46) { sc.beginPath(); for (let x = 0; x <= V.W; x += 30) sc.lineTo(x, y + Math.sin(x * 0.02 + y) * 8); sc.stroke(); }
  sc.globalAlpha = 1;
  const cell = 14, gw = Math.ceil(V.W / cell), gh = Math.ceil(V.H / cell);
  const pebbles = []; for (let i = 0; i < 40; i++) pebbles.push([rnd(0, V.W), rnd(top, V.H), rnd(3, 10), pick(['#5a432c', '#7d6143', '#84705a'])]);
  dig = { id, top, pieces, sand, sc, cell, gw, gh, grid: new Uint8Array(gw * gh), idle: 0, doneT: -1, pebbles, sndT: 0 };
  for (const p of pieces) if (p.found) clearAround(p);
  if (!keep) { go('dig'); K.say(IDS.includes(id) ? 'dig_go' : 'dig_go2'); }
}
function brushR() { return clamp(u() * 0.065, 30, 60); }
function erase(x, y, R) {
  const d = dig, g = d.sc.createRadialGradient(x, y, R * 0.55, x, y, R);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  d.sc.globalCompositeOperation = 'destination-out'; d.sc.fillStyle = g; d.sc.beginPath(); d.sc.arc(x, y, R, 0, TAU); d.sc.fill();
  d.sc.globalCompositeOperation = 'source-over';
  const r = R * 0.85, x0 = Math.max(0, Math.floor((x - r) / d.cell)), x1 = Math.min(d.gw - 1, Math.floor((x + r) / d.cell));
  const y0 = Math.max(0, Math.floor((y - r) / d.cell)), y1 = Math.min(d.gh - 1, Math.floor((y + r) / d.cell));
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) if (dist((gx + 0.5) * d.cell, (gy + 0.5) * d.cell, x, y) <= r) d.grid[gy * d.gw + gx] = 1;
}
function clearAround(p) { const R = p.pc.r * p.s * 1.25; for (let a = 0; a < 6; a++) erase(p.x + Math.cos(a) * R * 0.4, p.y + Math.sin(a) * R * 0.4, R); }
function dugShare(p) {
  const d = dig, r = p.pc.r * p.s * 0.75; let n = 0, m = 0;
  for (let gy = Math.floor((p.y - r) / d.cell); gy <= (p.y + r) / d.cell; gy++) for (let gx = Math.floor((p.x - r) / d.cell); gx <= (p.x + r) / d.cell; gx++) {
    if (gx < 0 || gy < 0 || gx >= d.gw || gy >= d.gh || dist((gx + 0.5) * d.cell, (gy + 0.5) * d.cell, p.x, p.y) > r) continue;
    m++; if (d.grid[gy * d.gw + gx]) n++;
  }
  return m ? n / m : 1;
}
function scratch(x0, y0, x1, y1) {
  const d = dig, R = brushR(), n = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) / (R * 0.4)));
  for (let i = 1; i <= n; i++) erase(lerp(x0, x1, i / n), lerp(y0, y1, i / n), R);
  d.idle = 0;
  if (V.t - d.sndT > 0.07) { d.sndT = V.t; K.sfx.scratch(); K.burst(x1, y1, 2, { cols: ['#e8c98a', '#d3ad68', '#f6e2b5'], sp: 160, size: 9, minSize: 4, life: 0.6 }); }
  for (const p of d.pieces) {
    if (p.found || dugShare(p) < 0.6) continue;
    p.found = true; p.ft = 0; clearAround(p);
    const n = d.pieces.filter((q) => q.found).length;
    K.sfx.ding(); K.burst(p.x, p.y, 14, { chars: ['✨', '⭐'], size: 30, g: 200 });
    if (n === 4) { d.doneT = 0; K.say('all_bones'); } else K.say('bone' + n);
  }
}
function drawDig() {
  const d = dig;
  c.fillStyle = '#6b5136'; c.fillRect(0, 0, V.W, V.H);
  for (const [x, y, r, col] of d.pebbles) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, TAU); c.fill(); }
  for (const p of d.pieces) {
    const pop = p.found ? 1 + Math.max(0, 0.35 - p.ft) * Math.sin(p.ft * 20) * 0.6 : 1;
    if (p.found) { c.fillStyle = 'rgba(255,225,120,' + (0.22 + Math.sin(V.t * 3) * 0.06) + ')'; c.beginPath(); c.arc(p.x, p.y, p.pc.r * p.s * 1.15, 0, TAU); c.fill(); }
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(p.s * pop, p.s * pop); c.translate(-p.pc.x, -p.pc.y); A.drawSkeleton(c, d.id, { part: p.part }); c.restore();
  }
  c.drawImage(d.sand, 0, 0, V.W, V.H);
  // hint: glitrer der det ligger et bein man ikke har funnet
  if (d.idle > 5) { const p = d.pieces.find((q) => !q.found); if (p) { K.emoji('✨', p.x + Math.sin(V.t * 3) * 14, p.y + Math.cos(V.t * 2.3) * 10, 34 + Math.sin(V.t * 6) * 6); K.emoji('👆', p.x + 26, p.y + 44 + Math.sin(V.t * 5) * 8, 44); } }
  // teller øverst
  const bw = 250, bx = V.W / 2 - bw / 2, by = V.safe.top + 10;
  c.fillStyle = 'rgba(255,250,240,.92)'; K.rr(bx, by, bw, 56, 28); c.fill();
  d.pieces.forEach((p, i) => { const fp = d.pieces.filter((q) => q.found).length > i; c.globalAlpha = fp ? 1 : 0.22; K.emoji('🦴', bx + 38 + i * 58, by + 28, fp ? 36 : 30); });
  c.globalAlpha = 1;
}

// ---------- Sette sammen ----------
function startBuild(id) {
  build = { id, pieces: K.shuffle(PARTS.slice()).map((part, i) => ({ part, pc: A.partCenter(id, part), home: i, placed: false, x: null, y: null, sc: 0.5, pt: 9 })), idle: 0, doneT: -1 };
  go('build'); K.sayAfter('build_go');
}
function buildLayout(id) {
  const b = A.bounds(SP[id]);
  const trayH = clamp(V.H * 0.27, 110, 210), top = V.safe.top + 16, areaH = V.H - trayH - top - V.safe.bottom;
  const s = Math.min(V.W * 0.9 / b.w, areaH * 0.88 / b.h);
  return { s, ox: V.W / 2 - b.cx * s, oy: top + areaH / 2 + b.h * s / 2, trayH, trayY: V.H - V.safe.bottom - trayH, cw: V.W / 4 };
}
function pieceGoal(p, L) {
  if (p.placed) return { x: L.ox + p.pc.x * L.s, y: L.oy + p.pc.y * L.s, sc: L.s };
  return { x: (p.home + 0.5) * L.cw, y: L.trayY + L.trayH / 2, sc: Math.min(L.s, Math.min(L.cw, L.trayH) / (p.pc.r * 2.3)) };
}
function place(p) {
  p.placed = true; p.pt = 0; build.idle = 0;
  K.sfx.snap();
  const L = buildLayout(build.id); K.burst(L.ox + p.pc.x * L.s, L.oy + p.pc.y * L.s, 10, { chars: ['✨'], size: 26, g: 150 });
  if (build.pieces.every((q) => q.placed)) build.doneT = 0;
}
function drawBuild() {
  const b = build, L = buildLayout(b.id);
  c.fillStyle = '#8a6a47'; c.fillRect(0, 0, V.W, V.H);
  c.fillStyle = '#6b5136'; c.fillRect(0, L.trayY, V.W, V.H - L.trayY);
  c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 4; i++) { K.rr(i * L.cw + 8, L.trayY + 8, L.cw - 16, L.trayH - 16, 22); c.fill(); }
  c.save(); c.translate(L.ox, L.oy); c.scale(L.s, L.s);
  c.globalAlpha = 0.28; A.draw(c, b.id, { t: 0, sil: '#3d2c1a' }); c.globalAlpha = 1; c.restore();
  const list = b.pieces.slice().sort((p, q) => (drag && drag.p === p) - (drag && drag.p === q));
  for (const p of list) {
    const pop = 1 + Math.max(0, 0.3 - p.pt) * Math.sin(p.pt * 22) * 0.5;
    c.save(); c.translate(p.x, p.y); c.scale(p.sc * pop, p.sc * pop); c.translate(-p.pc.x, -p.pc.y); A.drawSkeleton(c, b.id, { part: p.part }); c.restore();
  }
  if (b.idle > 5 && !drag) {
    const p = b.pieces.find((q) => !q.placed);
    if (p) { const k = (V.t * 0.5) % 1, a = pieceGoal(p, L), t = { x: L.ox + p.pc.x * L.s, y: L.oy + p.pc.y * L.s }; K.emoji('👆', lerp(a.x, t.x, ease(k)) + 14, lerp(a.y, t.y, ease(k)) + 30, 48); }
  }
}

// ---------- Dinosauren blir levende ----------
function startAlive(id) {
  alive = { id, roared: false, isNew: !S.found.includes(id) };
  if (alive.isNew) { S.found.push(id); save(); }
  go('alive'); K.sfx.rumble();
}
function drawAlive() {
  const a = alive, L = buildLayout(a.id), sp = SP[a.id];
  const k = clamp((st - 1.1) / 0.9, 0, 1);
  const gy = Math.min(L.oy + 6, V.H * 0.9);
  c.fillStyle = '#8a6a47'; c.fillRect(0, 0, V.W, V.H);
  if (k > 0) { c.globalAlpha = k; A.scene(c, V.W, V.H, gy, V.t, { volcano: false }); c.globalAlpha = 1; }
  const shake = st < 1.2 ? Math.sin(st * 60) * 5 * (st / 1.2) : 0;
  const hop = st > 2.1 ? Math.abs(Math.sin((st - 2.1) * 5)) * 26 * Math.max(0, 1 - (st - 2.1) / 2.5) : 0;
  c.save(); c.translate(L.ox + shake, L.oy - hop); c.scale(L.s, L.s);
  if (k < 1) { c.globalAlpha = 1 - k; A.drawSkeleton(c, a.id); }
  if (k > 0) { c.globalAlpha = k; A.draw(c, a.id, { t: V.t, mouth: st > 2.1 && st < 3.2 ? Math.sin((st - 2.1) / 1.1 * Math.PI) : 0, blink: (V.t % 3.2) < 0.12 }); }
  c.restore(); c.globalAlpha = 1;
  const B = aliveBtn(L);
  if (st > 2.1) K.title(sp.name, V.W / 2, B.side ? L.trayY + L.trayH * 0.5 : L.trayY + L.trayH * 0.3, clamp(u() * 0.085, 26, 58), '#2b2140', V.W * (B.side ? 0.6 : 0.92));
  if (st > 3.5) K.button(B.x, B.y, B.r, '▶', { col: '#5bbd4e', pulse: true });
}

// På lave skjermer står knappen ved siden av navnet i stedet for under det.
function aliveBtn(L) { const r = clamp(u() * 0.075, 34, 54), side = L.trayH < 160; return { r, side, x: side ? V.W - V.safe.right - r - 20 : V.W / 2, y: side ? L.trayY + L.trayH * 0.5 : L.trayY + L.trayH * 0.72 }; }
// ---------- Dyreparken med innhegninger ----------
function startPark() {
  const grew = pensNeeded() > S.pens;
  if (grew) { S.pens = pensNeeded(); save(); }
  // Et nytt dyr som ikke har fått plass ennå, venter ved gjerdet til barnet drar det inn i en innhegning.
  const unz = S.found.filter((id) => S.zone[id] == null);
  let newId = null;
  if (unz.length === 1 && unz[0] === S.found[S.found.length - 1]) newId = unz[0];
  else if (unz.length) { S.found.forEach((id, i) => { if (S.zone[id] == null) S.zone[id] = i % S.pens; }); save(); }   // samling fra før innhegningene kom
  park = { dinos: S.found.map((id, i) => ({ id, zone: id === newId ? -1 : S.zone[id], fx: rnd(0, 1), fy: ((i * 3) % 8) / 7, tx: rnd(0, 1), ty: rnd(0, 1), dir: Math.random() < 0.5 ? -1 : 1,
      walk: rnd(0, 6), moving: 0, pause: rnd(0, 3), roarT: 9, snapT: 0, fleeT: 0, happyT: 0, sadT: 0, caught: 0, ph: i * 1.3 })),
    conf: [], any: false, nagT: 0, growlT: 1.5, idle: 0, ate: false };
  park.newcomer = park.dinos.find((d) => d.zone < 0) || null;
  go('park');
  const say = [];
  if (ALL.every((id) => S.found.includes(id)) && !S.toldAnimals) { S.toldAnimals = S.toldAll = true; save(); say.push('all_animals'); K.confetti(); K.sfx.fanfare(); }
  else if (IDS.every((id) => S.found.includes(id)) && !S.toldAll) { S.toldAll = true; save(); say.push('all_found'); K.confetti(); K.sfx.fanfare(); }
  if (grew) say.push('new_pens');
  if (park.newcomer) say.push('place_new', meat(newId) ? 'place_kjott' : 'place_blad'); else if (!say.length) say.push('park');
  K.sayAfter(say);
}
function parkLayout() {
  const n = ALL.length, barL = V.safe.left + 72, aw = V.W - barL - 12 - V.safe.right;      // hjem-knappen står til venstre for samlingen
  let barH = clamp(u() * 0.11, 50, 78);
  const rows = aw / n < 30 ? 2 : 1, per = Math.ceil(n / rows);          // på smale skjermer står samlingen i to rader
  if (rows === 2) barH *= 0.8;
  const g = GRIDS.find((q) => q[0] === S.pens) || GRIDS[0], land = V.W >= V.H * 1.1, gc = land ? g[1] : g[2], gr = land ? g[2] : g[1];
  const barAll = barH * rows, gy = V.safe.top + barAll + 16 + (V.H - V.safe.top - barAll) * (g[0] > 3 ? 0.13 : 0.2);
  const r = clamp(u() * 0.085, 36, 60), bot = V.H - V.safe.bottom, zw = V.W / gc, zh = (bot - gy) / gr;
  const bw = Math.min(aw, per * barH * 1.05);
  return { barH, rows, per, bw, barX: barL + (aw - bw) / 2, gy, r, bot, gc, gr, zw, zh, n: g[0],
    bx: V.W - V.safe.right - r - 16, by: bot - r - 16, s: clamp(Math.min(zw / 520, zh / 300), 0.16, 0.8) };
}
function zoneRect(i, L) { return { x: (i % L.gc) * L.zw, y: L.gy + Math.floor(i / L.gc) * L.zh, w: L.zw, h: L.zh }; }
// Området dyrene kan gå i inne i en innhegning: (x0, y0) er hjørnet, (sx, sy) er størrelsen.
function zoneSpan(i, L) { const z = zoneRect(i, L), k = L.gr === 1 ? 0.34 : 0.5; return { x0: z.x + z.w * 0.16, sx: z.w * 0.68, y0: z.y + z.h * k, sy: z.h * (0.95 - k) }; }
function zoneAt(x, y, L) { return clamp(Math.floor((y - L.gy) / L.zh), 0, L.gr - 1) * L.gc + clamp(Math.floor(x / L.zw), 0, L.gc - 1); }
function zoneCenter(i, L) { const z = zoneSpan(i, L); return { x: z.x0 + z.sx / 2, y: z.y0 + z.sy / 2 }; }
function dinoPos(d, L) {
  const fit = Math.min(1, 300 / A.bounds(SP[d.id]).h + 0.25);
  if (d.held) return { x: d.hx, y: d.hy, s: L.s * fit * 1.1 };
  if (d.zone < 0) return { x: V.W / 2, y: L.gy + 4, s: Math.max(L.s, 0.3) * fit };
  const z = zoneSpan(d.zone, L);
  let x = z.x0 + d.fx * z.sx, y = z.y0 + d.fy * z.sy;
  if (d.fly) { const k = ease(d.fly.t / FLY); x = lerp(d.fly.x, x, k); y = lerp(d.fly.y, y, k) - Math.sin(k * Math.PI) * 150 * L.s; }
  return { x, y, s: L.s * fit * lerp(0.9, 1.08, clamp((y - L.gy) / (L.bot - L.gy), 0, 1)) };
}
const FLY = 0.7;                                          // sekunder et dyr bruker på å hoppe over gjerdet
const members = (i, skip) => park.dinos.filter((d) => d.zone === i && !d.held && !d.fly && !d.gone && d !== skip);
// Kan dyret bo i innhegningen uten bråk? Planteetere kan bo sammen, et rovdyr må bo alene.
const fits = (d, i) => { const m = members(i, d); return meat(d.id) ? m.length === 0 : m.every((q) => !meat(q.id)); };
// Det neste lure flyttet (brukes til hjelpehånden): det nye dyret, eller et dyr fra en innhegning med bråk.
function bestMove() {
  let d = park.newcomer;
  if (!d) {
    const i = park.conf.indexOf(true); if (i < 0) return null;
    const m = members(i), pr = m.filter((q) => meat(q.id)), pl = m.filter((q) => !meat(q.id));
    d = pr.length > 1 || pl.length > 1 ? pr[0] : pl[0];
  }
  const zs = []; for (let i = 0; i < S.pens; i++) if (i !== d.zone) zs.push(i);
  const score = (i) => { const m = members(i, d); return fits(d, i) ? (m.length ? 100 - m.length : 50) : -m.length; };
  return { d, zone: zs.sort((a, b) => score(b) - score(a))[0] };
}
const slowMax = 50;
function stepTo(d, tx, ty, sp, dt, z) {
  const dx = (tx - d.fx) * z.sx, dy = (ty - d.fy) * z.sy, m = Math.hypot(dx, dy);
  if (m < 3) return true;
  const k = Math.min(m, sp * dt) / m; d.fx += dx * k / z.sx; d.fy += dy * k / z.sy;
  if (Math.abs(dx) > 4) d.dir = dx > 0 ? 1 : -1;
  d.walk += dt * (sp > slowMax ? 11 : 5); d.moving = 1; return false;
}
function updatePark(dt) {
  const P = park, L = parkLayout(); P.idle += dt;
  const slow = 40 * L.s + 12, fast = 100 * L.s + 35;      // jakten går ikke fortere enn at et barn rekker å ta tak i dyrene
  let any = false, hunt = false;
  for (let i = 0; i < S.pens; i++) {
    const m = members(i), z = zoneSpan(i, L), preds = m.filter((d) => meat(d.id)), prey = m.filter((d) => !meat(d.id));
    const conf = P.conf[i] = preds.length > 0 && m.length > 1; any = any || conf; hunt = hunt || (conf && prey.length > 0);
    const px = (a, b) => Math.hypot((a.fx - b.fx) * z.sx, (a.fy - b.fy) * z.sy);
    for (const d of m) {
      if (d.gone) continue;
      d.roarT += dt; d.happyT -= dt; d.sadT -= dt; d.moving = 0; d.chase = d.scared = false;
      if (!conf) {
        d.caught = 0;
        if (d.pause > 0) { d.pause -= dt; continue; }
        if (stepTo(d, d.tx, d.ty, slow, dt, z) || Math.random() < dt * 0.1) { d.pause = rnd(1, 3.5); d.tx = rnd(0, 1); d.ty = rnd(0, 1); }
      } else if (meat(d.id)) {
        // Rovdyret går løs på det nærmeste dyret: planteetere jager det, andre rovdyr slåss det med.
        d.chase = true; d.pause = 0;
        if (d.snapT > 0) { d.snapT -= dt; continue; }
        const t = m.filter((q) => q !== d && !q.gone).sort((a, b) => (meat(a.id) - meat(b.id)) || (px(d, a) - px(d, b)))[0];
        if (!t) continue;
        stepTo(d, t.fx, t.fy, fast, dt, z);
        if (px(d, t) > 60 * L.s + 24) continue;
        const p = dinoPos(t, L), q = dinoPos(d, L);
        if (meat(t.id)) {
          // to rovdyr braker sammen og spretter fra hverandre igjen
          d.snapT = 1; t.snapT = 1.2; d.roarT = t.roarT = 0; K.sfx.crack(); K.sfx.stomp();
          K.burst((p.x + q.x) / 2, (p.y + q.y) / 2 - 50 * p.s, 6, { chars: ['💥', '💢', '💨'], size: 34, g: 100, sp: 170 });
          const dx = d.fx >= t.fx ? 1 : -1; d.fx = clamp(d.fx + dx * 0.22, 0, 1); t.fx = clamp(t.fx - dx * 0.22, 0, 1);
        } else if (S.eat && ++t.caught >= 2) {
          // spisevalget er på: andre gang rovdyret når fram, spiser det dyret, og det må graves fram på nytt
          t.gone = true; P.ate = true; d.snapT = 2; d.happyT = 2.5; d.roarT = 0.3;
          K.sfx.chomp(); setTimeout(K.sfx.chomp, 180); setTimeout(K.sfx.chomp, 360);
          K.burst(p.x, p.y - 40 * p.s, 9, { chars: ['🦴', '💨'], size: 30, g: 350, sp: 200 });
          S.found = S.found.filter((id) => id !== t.id); delete S.zone[t.id]; save(); K.say('eaten');
        } else {
          d.snapT = 0.8; t.roarT = 0; t.fleeT = 0; K.sfx.squeak();
          K.burst(p.x, p.y - 60 * p.s, 5, { chars: ['💦'], size: 26, g: 300, sp: 180 });
        }
      } else {
        // Planteeteren flykter dit det er lengst til rovdyrene.
        d.scared = true; d.pause = 0; d.fleeT -= dt;
        if (d.fleeT <= 0) {
          let best = -1;
          for (let k = 0; k < 7; k++) { const c0 = { fx: rnd(0, 1), fy: rnd(0, 1) }, sc = Math.min(...preds.map((q) => px(q, c0))); if (sc > best) { best = sc; d.tx = c0.fx; d.ty = c0.fy; } }
          d.fleeT = rnd(0.7, 1.3);
        }
        stepTo(d, d.tx, d.ty, fast * 1.15, dt, z);
      }
    }
    if (conf && (P.growlT -= dt) <= 0) { P.growlT = rnd(2.6, 4); voice(pick(preds).id, 0.22); }
  }
  if (P.dinos.some((d) => d.gone)) P.dinos = P.dinos.filter((d) => !d.gone);
  for (const d of P.dinos) if (d.fly) {
    d.fly.t += dt; d.walk += dt * 11; d.moving = 1;
    if (d.fly.t >= FLY) { d.fly = null; d.pause = 1.5; const p = dinoPos(d, L); K.sfx.stomp(); K.burst(p.x, p.y, 6, { cols: ['#cfe8a8', '#a9d67f', '#f6e2b5'], sp: 140, size: 12, minSize: 5, life: 0.6, g: 200 }); }
  }
  for (const d of P.dinos) if (d.held || d.zone < 0) { d.roarT += dt; d.walk += dt * 9; d.moving = d.held ? 1 : 0; d.chase = d.scared = false; d.caught = 0; }
  if (any && !P.any) { P.nagT = 0; P.ate = false; }
  if (any) { P.nagT -= dt; if (P.nagT <= 0 && !K.speaking() && !drag) { P.nagT = 20; K.sayAfter(hunt ? 'chase' : 'fight2'); } }
  if (!any && P.any && !P.newcomer && !drag && !P.ate) {
    // Fred i alle innhegningene
    K.say('peace'); K.sfx.ding();
    for (const d of P.dinos) { d.happyT = 3; d.pause = 1.2; const p = dinoPos(d, L); K.burst(p.x, p.y - 80 * p.s, 3, { chars: ['💚', '✨'], size: 28, g: -60, sp: 90, life: 1.4 }); }
  }
  if (!drag) P.any = any;
}
function drop(d, x, y) {
  const L = parkLayout(), was = d.zone;
  d.held = false; d.zone = zoneAt(x, y, L);
  const z = zoneSpan(d.zone, L);
  d.fx = clamp((x - z.x0) / z.sx, 0, 1); d.fy = clamp((y - z.y0) / z.sy, 0, 1); d.tx = d.fx; d.ty = d.fy; d.pause = 1; d.fleeT = 0; d.snapT = 0.5; d.caught = 0;
  S.zone[d.id] = d.zone; save(); park.idle = 0;
  if (park.newcomer === d) park.newcomer = null;
  const p = dinoPos(d, L);
  K.sfx.stomp(); K.burst(p.x, p.y, 8, { cols: ['#cfe8a8', '#a9d67f', '#f6e2b5'], sp: 150, size: 12, minSize: 5, life: 0.6, g: 200 });
  if (was < 0 && fits(d, d.zone)) { K.sfx.ding(); d.happyT = 2.5; if (!park.conf.some(Boolean)) K.say('park'); }
}
// Barnet har trykket på et rovdyr som slåss: det vinner. Taperne hopper over gjerdet til en annen innhegning,
// eller blir spist hvis spisevalget er på.
function win(d, rivals) {
  const P = park, L = parkLayout(), p = dinoPos(d, L);
  d.roarT = 0; d.happyT = 3.5; d.snapT = 2; P.idle = 0; P.ate = true;         // (ate: ikke si «fred» oppå dette)
  voice(d.id, 0.5); K.sfx.fanfare();
  K.burst(p.x, p.y - 110 * p.s, 9, { chars: ['👑', '⭐', '✨'], size: 34, g: 160, sp: 200, up: 120 });
  for (const r of rivals) {
    const q = dinoPos(r, L);
    if (S.eat) {
      r.gone = true; K.sfx.chomp(); setTimeout(K.sfx.chomp, 180); setTimeout(K.sfx.chomp, 360);
      K.burst(q.x, q.y - 40 * q.s, 9, { chars: ['🦴', '💨'], size: 30, g: 350, sp: 200 });
      S.found = S.found.filter((id) => id !== r.id); delete S.zone[r.id];
    } else {
      const zs = []; for (let i = 0; i < S.pens; i++) if (i !== r.zone) zs.push(i);
      const score = (i) => (fits(r, i) ? 1000 : 0) - members(i, r).length * 10 - Math.abs(i % L.gc - r.zone % L.gc) - Math.abs(Math.floor(i / L.gc) - Math.floor(r.zone / L.gc));
      r.fly = { x: q.x, y: q.y, t: 0 }; r.zone = zs.sort((a, b) => score(b) - score(a))[0];
      r.fx = r.tx = rnd(0.2, 0.8); r.fy = r.ty = rnd(0.2, 0.8); r.sadT = 4; r.snapT = 0; r.caught = 0; S.zone[r.id] = r.zone;
      K.sfx.whoosh(); K.burst(q.x, q.y - 40 * q.s, 5, { chars: ['💨'], size: 30, g: 0, sp: 120 });
    }
  }
  save(); K.say(['name_' + d.id, S.eat ? 'won_eat' : 'won']);
}
function fenceRow(y, h, x0, x1) {
  const n = Math.max(3, Math.round((x1 - x0) / (h * 1.5)));
  for (let j = 0; j <= n; j++) { const x = lerp(x0, x1, j / n); A.fencePost(c, x, y, h, j < n ? lerp(x0, x1, (j + 1) / n) : null, y, h); }
}
const ZONE_TINT = [null, 'rgba(244,222,140,.5)', 'rgba(52,140,96,.32)'];
function drawPark() {
  const L = parkLayout(), P = park, held = drag && drag.d && drag.d.held ? drag.d : null;
  A.scene(c, V.W, V.H, L.gy, V.t, {});
  A.palm(c, V.W * 0.06, L.gy + 4, L.s * 1.5, V.t); A.palm(c, V.W * 0.95, L.gy + 6, L.s * 1.8, V.t + 2);
  for (let i = 0; i < 6; i++) A.fern(c, V.W * (0.12 + i * 0.16), L.gy + 4, L.s * 1.3, V.t);
  // bakken i hver innhegning: egen farge, rød når det er bråk, og grønn/rød mens man bærer et dyr
  for (let i = 0; i < L.n; i++) {
    const z = zoneRect(i, L), tint = ZONE_TINT[(i % L.gc + Math.floor(i / L.gc)) % 3], h = z.h + (Math.floor(i / L.gc) === L.gr - 1 ? V.safe.bottom : 0);
    if (tint) { c.fillStyle = tint; c.fillRect(z.x, z.y, z.w, h); }
    let col = null;
    if (held) col = fits(held, i) ? 'rgba(90,220,90,' : 'rgba(255,70,50,';
    else if (P.conf[i]) col = 'rgba(255,70,50,';
    if (col) { c.fillStyle = col + (0.2 + Math.sin(V.t * 5) * 0.07) + ')'; c.fillRect(z.x, z.y, z.w, h); }
  }
  const ph = clamp(L.zh * 0.17, 14, 60);
  fenceRow(L.gy + 8, ph, -10, V.W + 10);
  // dyr og gjerder tegnes bakfra og framover
  const items = [];
  for (let i = 1; i < L.gc; i++) {
    const n = Math.max(4, Math.round((L.bot - L.gy) / (ph * 1.1)));
    const at = (j) => ({ x: i * L.zw, y: lerp(L.gy + 8, V.H + 10, j / n) });
    for (let j = 0; j <= n; j++) { const a = at(j), b = j < n ? at(j + 1) : null; items.push({ y: a.y, draw() { A.fencePost(c, a.x, a.y, ph, b && b.x, b && b.y, ph); } }); }
  }
  for (let i = 1; i < L.gr; i++) { const y = L.gy + i * L.zh; items.push({ y: y + 0.5, draw() { fenceRow(y, ph, -10, V.W + 10); } }); }
  for (const d of P.dinos) {
    if (d.held || d.zone < 0) continue;
    const p = dinoPos(d, L); items.push({ y: d.fly ? V.H * 2 : p.y, draw() { drawDino(d, p); } });
  }
  items.sort((a, b) => a.y - b.y); for (const it of items) it.draw();
  for (let i = 0; i < L.n; i++) if (P.conf[i] && !held) { const z = zoneRect(i, L); K.emoji('❗', z.x + z.w / 2, z.y + z.h * 0.2 + Math.sin(V.t * 6) * 5, clamp(Math.min(u() * 0.07, z.h * 0.3), 24, 54)); }
  // samlingen øverst
  const cw = L.bw / L.per, bx = L.barX, by = V.safe.top + 10;
  c.fillStyle = 'rgba(255,250,240,.9)'; K.rr(bx, by, L.bw, L.barH * L.rows, L.barH / 2); c.fill();
  ALL.forEach((id, i) => {
    const x = bx + (i % L.per + 0.5) * cw, y = by + L.barH * (Math.floor(i / L.per) + 0.8), b = A.bounds(SP[id]), s = Math.min(cw * 0.82 / b.w, L.barH * 0.62 / b.h);
    c.save(); c.translate(x - b.cx * s, y); c.scale(s, s);
    if (S.found.includes(id)) A.draw(c, id, { t: 0 }); else { c.globalAlpha = 0.22; A.draw(c, id, { t: 0, sil: '#2b2140' }); }
    c.restore(); c.globalAlpha = 1;
  });
  // det nye dyret venter ved gjerdet, og dyret man bærer tegnes øverst
  for (const d of P.dinos) {
    if (!d.held && d.zone >= 0) continue;
    const p = dinoPos(d, L), b = A.bounds(SP[d.id]);
    if (!d.held) { c.fillStyle = 'rgba(255,240,150,' + (0.5 + Math.sin(V.t * 4) * 0.15) + ')'; c.beginPath(); c.arc(p.x, p.y - b.h * p.s * 0.45, Math.max(b.w, b.h) * p.s * 0.62, 0, TAU); c.fill(); p.y -= Math.abs(Math.sin(V.t * 4)) * 10; }
    drawDino(d, p);
    const fx = p.x + b.w * p.s * 0.42, fy = p.y - b.h * p.s - 4, fr = clamp(u() * 0.04, 17, 26);
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.fill(); K.emoji(FOOD[SP[d.id].diet], fx, fy, fr * 1.2);
  }
  if (!P.newcomer) K.button(L.bx, L.by, L.r, '⛏️', { col: '#ffb347', pulse: !P.conf.some(Boolean) });
  // hjelpehånd: viser hvor et dyr kan flyttes
  if (!drag && P.idle > (P.newcomer ? 4 : 7)) {
    // der rovdyr slåss, peker hånden på et av dem: trykk på den som skal vinne
    const fz = P.newcomer ? -1 : P.conf.findIndex((q, i) => q && members(i).filter((d) => meat(d.id)).length > 1);
    const mv = fz >= 0 ? null : bestMove();
    if (fz >= 0) { const a = dinoPos(members(fz).filter((d) => meat(d.id))[Math.floor(V.t / 2.5) % 2], L); K.emoji('👆', a.x + 14, a.y - 20 * a.s + Math.abs(Math.sin(V.t * 5)) * 14, 48); }
    if (mv) { const a = dinoPos(mv.d, L), t = zoneCenter(mv.zone, L), k = ease((V.t * 0.45) % 1); K.emoji('👆', lerp(a.x, t.x, k) + 14, lerp(a.y - 50 * a.s, t.y, k) + 30, 48); }
  }
}
function drawDino(d, p) {
  const hop = d.roarT < 0.6 ? Math.sin(d.roarT / 0.6 * Math.PI) * 24 * p.s : 0;
  if (!d.held) { c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(p.x, p.y, 90 * p.s, 14 * p.s, 0, 0, TAU); c.fill(); }
  c.save(); c.translate(p.x, p.y - hop); if (d.held) c.rotate(Math.sin(V.t * 9) * 0.06); c.scale(p.s * d.dir, p.s);
  A.draw(c, d.id, { t: V.t + d.ph, walk: d.walk, moving: d.moving, mouth: d.roarT < 1 ? Math.sin(d.roarT * Math.PI) : d.chase ? 0.4 + Math.sin(V.t * 11 + d.ph) * 0.35 : 0,
    blink: ((V.t + d.ph) % 3.4) < 0.12, sad: d.scared || d.sadT > 0, happy: d.happyT > 0 });
  c.restore();
}

// ---------- Forside ----------
function drawTitle() {
  const gy = V.H * 0.7;
  A.scene(c, V.W, V.H, gy, V.t, {});
  c.fillStyle = '#e8c98a'; c.fillRect(0, gy, V.W, V.H - gy);
  c.fillStyle = '#d3ad68'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(V.W * ((i * 0.137 + 0.05) % 1), gy + 20 + (i % 4) * (V.H - gy) * 0.22, 60, 9, 0, 0, TAU); c.fill(); }
  const b = A.bounds(SP.trex), s = Math.min(V.W * 0.7 / b.w, V.H * 0.3 / b.h);
  c.save(); c.translate(V.W / 2 - b.cx * s, gy + 10); c.scale(s, s); A.drawSkeleton(c, 'trex'); c.restore();
  // en løve og en tiger titter fram, så man ser at det er flere slags dyr å finne
  const as = clamp(u() / 900, 0.3, 0.75);
  for (const [id, x, dir] of [['love', 0.16, 1], ['tiger', 0.86, -1]]) { c.save(); c.translate(V.W * x, gy + 6); c.scale(as * dir, as); A.draw(c, id, { t: V.t, blink: (V.t % 3.1) < 0.12 }); c.restore(); }
  K.title('Dyregraveren', V.W / 2, V.safe.top + V.H * 0.14, clamp(u() * 0.13, 36, 84), '#a8571c', V.W * 0.9);
  K.emoji('⛏️', V.W / 2 + Math.sin(V.t * 2) * 6, V.safe.top + V.H * 0.27, clamp(u() * 0.09, 30, 60), Math.sin(V.t * 4) * 0.25);
  K.button(V.W / 2, V.H * 0.86 - V.safe.bottom, clamp(u() * 0.1, 40, 64), '▶', { col: '#5bbd4e', pulse: true });
  K.drawSound();
  // valg for voksne: skal rovdyrene kunne spise de andre dyrene?
  const e = eatBtn(); K.button(e.x, e.y, e.r, null, { col: S.eat ? '#ffd9a0' : '#fffaf0' });
  c.globalAlpha = S.eat ? 1 : 0.4; K.emoji('🍖', e.x, e.y, e.r * 1.05); c.globalAlpha = 1;
  if (!S.eat) { c.strokeStyle = '#e0483a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(e.x - e.r * 0.6, e.y + e.r * 0.6); c.lineTo(e.x + e.r * 0.6, e.y - e.r * 0.6); c.stroke(); }
}
function eatBtn() { const r = 24; return { x: V.W - V.safe.right - r - 12, y: V.safe.top + r * 3 + 24, r }; }

// ---------- Løkke og trykk ----------
V.onResize = () => { if (scene === 'dig' && dig && (dig.sand.width !== V.W || dig.sand.height !== V.H)) startDig(dig.id, dig.pieces); };
K.run({
  update(dt) {
    st += dt;
    if (scene === 'dig') {
      const d = dig; d.idle += dt; for (const p of d.pieces) p.ft += dt;
      if (d.doneT >= 0) { d.doneT += dt; if (d.doneT > 2.2) startBuild(d.id); }
    } else if (scene === 'build') {
      const b = build, L = buildLayout(b.id); b.idle += dt;
      for (const p of b.pieces) {
        p.pt += dt;
        if (drag && drag.p === p) { p.sc = lerp(p.sc, L.s, 0.25); continue; }
        const g = pieceGoal(p, L);
        if (p.x == null) { p.x = g.x; p.y = g.y; p.sc = g.sc; }
        const k = 1 - Math.pow(0.0005, dt); p.x = lerp(p.x, g.x, k); p.y = lerp(p.y, g.y, k); p.sc = lerp(p.sc, g.sc, k);
      }
      if (b.doneT >= 0) { b.doneT += dt; if (b.doneT > 0.9) startAlive(b.id); }
    } else if (scene === 'alive') {
      const a = alive;
      if (!a.roared && st > 2.1) { a.roared = true; voice(a.id, 0.5); K.confetti(); K.sfx.fanfare(); K.say('found_' + a.id); }
    } else if (scene === 'park') updatePark(dt);
  },
  draw() {
    if (scene === 'title') drawTitle(); else if (scene === 'dig') drawDig(); else if (scene === 'build') drawBuild(); else if (scene === 'alive') drawAlive(); else drawPark();
    if (scene !== 'title') K.drawHome();
    K.drawParts();
  },
  down(x, y) {
    if (scene === 'title') {
      if (K.soundHit(x, y)) return;
      const e = eatBtn(); if (K.hit(x, y, e.x, e.y, e.r)) { S.eat = !S.eat; save(); K.sfx.tap(); K.say(S.eat ? 'eat_on' : 'eat_off'); return; }
      K.sfx.pop(); if (S.found.length) startPark(); else { startDig(); }
    } else if (K.homeHit(x, y)) go('title');
    else if (scene === 'dig') { drag = { x, y }; scratch(x, y, x, y); }
    else if (scene === 'build') {
      const L = buildLayout(build.id); let best = null, bd = 1e9;
      for (const p of build.pieces) { if (p.placed) continue; const d = dist(x, y, p.x, p.y); if (d < Math.max(L.cw * 0.5, p.pc.r * p.sc * 1.2) && d < bd) { bd = d; best = p; } }
      if (best) { drag = { p: best, x0: x, y0: y, moved: false }; K.sfx.tap(); build.idle = 0; }
    } else if (scene === 'alive') {
      if (st > 3.5) { K.sfx.pop(); startPark(); }
    } else if (scene === 'park') {
      const L = parkLayout(); park.idle = 0;
      if (!park.newcomer && K.hit(x, y, L.bx, L.by, L.r)) { K.sfx.pop(); startDig(); return; }
      let best = null, bd = 1e9;
      for (const d of park.dinos) { const p = dinoPos(d, L), b = A.bounds(SP[d.id]); const dd = dist(x, y, p.x + b.cx * p.s * d.dir * 0.3, p.y - b.h * p.s * 0.45); if (dd < Math.max(60, b.w * p.s * 0.45) && dd < bd) { bd = dd; best = d; } }
      if (best) { const p = dinoPos(best, L); drag = { d: best, x0: x, y0: y, ox: p.x - x, oy: p.y - y, moved: false }; }
      else if (park.newcomer && y > L.gy) drop(park.newcomer, x, y);       // et trykk i en innhegning sender det nye dyret dit
    }
  },
  move(x, y) {
    if (!drag) return;
    if (scene === 'dig') { scratch(drag.x, drag.y, x, y); drag.x = x; drag.y = y; }
    else if (scene === 'build') { const p = drag.p; if (dist(x, y, drag.x0, drag.y0) > 10) drag.moved = true; p.x = x; p.y = y; build.idle = 0; }
    else if (scene === 'park') {
      // Løfter dyret når fingeren har flyttet seg litt; ellers er det et vanlig trykk.
      const d = drag.d; park.idle = 0;
      if (!drag.moved && dist(x, y, drag.x0, drag.y0) > 12) { drag.moved = true; d.held = true; K.sfx.whoosh(); }
      if (drag.moved) { d.hx = x + drag.ox; d.hy = y + drag.oy; }
    }
  },
  up(x, y) {
    if (!drag) return;
    if (scene === 'build') {
      const p = drag.p, L = buildLayout(build.id), tx = L.ox + p.pc.x * L.s, ty = L.oy + p.pc.y * L.s;
      // slipper man i nærheten, smetter beinet på plass. Et kort trykk sender det også på plass.
      if (!drag.moved || dist(p.x, p.y, tx, ty) < Math.max(80, p.pc.r * L.s * 1.1)) place(p);
    } else if (scene === 'park') {
      const d = drag.d;
      if (drag.moved) drop(d, d.hx, d.hy);
      else {
        // et trykk på et rovdyr som slåss, gjør det til vinner; ellers brøler dyret og spillet sier navnet
        const rivals = d.zone >= 0 && meat(d.id) && !d.fly ? members(d.zone, d).filter((q) => meat(q.id)) : [];
        if (rivals.length) win(d, rivals);
        else { d.roarT = 0; d.pause = 1.5; voice(d.id, 0.45); K.say('name_' + d.id); }
      }
    }
    drag = null;
  },
});
K.setTitle(true);
DINO.game = { get scene() { return scene; }, get dig() { return dig; }, get build() { return build; }, get park() { return park; }, get st() { return st; }, S, ALL, buildLayout, parkLayout, dinoPos, zoneCenter, startPark, meat, eatBtn };
})();
