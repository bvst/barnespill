'use strict';
/* Dinograveren – grav fram bein, sett sammen skjelettet og fyll dinoparken. */
(function () {
const K = DINO.core, A = DINO.art;
const { c, V, TAU, clamp, lerp, ease, rnd, pick, dist } = K;
const SP = DINO.SPECIES, IDS = DINO.IDS, PARTS = DINO.PARTS;
const KEY = 'dinograveren_v1';
const S = K.load(KEY, { found: [], toldAll: false });
const save = () => K.save(KEY, S);

let scene = 'title', st = 0;
let dig = null, build = null, alive = null, park = null, drag = null;
function go(s) { scene = s; st = 0; drag = null; K.setTitle(s === 'title'); }
function nextId() { const left = IDS.filter((id) => !S.found.includes(id)); return left.length ? left[0] : pick(IDS); }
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
  if (!keep) { go('dig'); K.say('dig_go'); }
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
// ---------- Dinoparken ----------
function startPark() {
  park = { dinos: S.found.map((id, i) => ({ id, x: rnd(0.15, 0.85), dir: Math.random() < 0.5 ? -1 : 1, walk: rnd(0, 6), pause: rnd(0, 3), roarT: 9, row: ((i * 3) % 8) / 2 })) };
  go('park');
  if (S.found.length === IDS.length && !S.toldAll) { S.toldAll = true; save(); K.say('all_found'); K.confetti(); K.sfx.fanfare(); } else K.sayAfter('park');
}
function parkLayout() {
  const barH = clamp(u() * 0.11, 50, 78), gy = V.safe.top + barH + 20 + (V.H - V.safe.top - barH) * 0.3;
  const r = clamp(u() * 0.085, 36, 60);
  return { barH, gy, r, bx: V.W - V.safe.right - r - 16, by: V.H - V.safe.bottom - r - 16, s: clamp(Math.min((V.H - gy) / 620, V.W / 1000), 0.25, 0.85) };
}
function dinoPos(d, L) {
  const k = d.row / 4, y = lerp(L.gy + (V.H - L.gy) * 0.22, V.H - V.safe.bottom - 14, k), s = L.s * lerp(0.8, 1.1, k) * Math.min(1, 300 / A.bounds(SP[d.id]).h + 0.25);
  return { x: lerp(V.W * 0.08, V.W * 0.92, d.x), y, s };
}
function drawPark() {
  const L = parkLayout();
  A.scene(c, V.W, V.H, L.gy, V.t, {});
  A.palm(c, V.W * 0.06, L.gy + 14, L.s * 1.5, V.t); A.palm(c, V.W * 0.95, L.gy + 30, L.s * 1.8, V.t + 2);
  for (let i = 0; i < 6; i++) A.fern(c, V.W * (0.12 + i * 0.16), L.gy + 12 + (i % 2) * 18, L.s * 1.3, V.t);
  for (const d of park.dinos.slice().sort((a, b) => a.row - b.row)) {
    const p = dinoPos(d, L), hop = d.roarT < 0.6 ? Math.sin(d.roarT / 0.6 * Math.PI) * 24 * p.s : 0;
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(p.x, p.y, 90 * p.s, 14 * p.s, 0, 0, TAU); c.fill();
    c.save(); c.translate(p.x, p.y - hop); c.scale(p.s * d.dir, p.s);
    A.draw(c, d.id, { t: V.t + d.row, walk: d.walk, moving: d.pause > 0 ? 0 : 1, mouth: d.roarT < 1 ? Math.sin(d.roarT * Math.PI) : 0, blink: ((V.t + d.row * 1.3) % 3.4) < 0.12 });
    c.restore();
  }
  // samlingen øverst
  const n = IDS.length, bw = Math.min(V.W - 24 - V.safe.left - V.safe.right, n * L.barH * 1.05), cw = bw / n, bx = V.W / 2 - bw / 2, by = V.safe.top + 10;
  c.fillStyle = 'rgba(255,250,240,.9)'; K.rr(bx, by, bw, L.barH, L.barH / 2); c.fill();
  IDS.forEach((id, i) => {
    const x = bx + (i + 0.5) * cw, y = by + L.barH * 0.78, b = A.bounds(SP[id]), s = Math.min(cw * 0.82 / b.w, L.barH * 0.62 / b.h);
    c.save(); c.translate(x - b.cx * s, y); c.scale(s, s);
    if (S.found.includes(id)) A.draw(c, id, { t: 0 }); else { c.globalAlpha = 0.22; A.draw(c, id, { t: 0, sil: '#2b2140' }); }
    c.restore(); c.globalAlpha = 1;
  });
  K.button(L.bx, L.by, L.r, '⛏️', { col: '#ffb347', pulse: true });
}

// ---------- Forside ----------
function drawTitle() {
  const gy = V.H * 0.7;
  A.scene(c, V.W, V.H, gy, V.t, {});
  c.fillStyle = '#e8c98a'; c.fillRect(0, gy, V.W, V.H - gy);
  c.fillStyle = '#d3ad68'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(V.W * ((i * 0.137 + 0.05) % 1), gy + 20 + (i % 4) * (V.H - gy) * 0.22, 60, 9, 0, 0, TAU); c.fill(); }
  const b = A.bounds(SP.trex), s = Math.min(V.W * 0.7 / b.w, V.H * 0.3 / b.h);
  c.save(); c.translate(V.W / 2 - b.cx * s, gy + 10); c.scale(s, s); A.drawSkeleton(c, 'trex'); c.restore();
  K.title('Dinograveren', V.W / 2, V.safe.top + V.H * 0.14, clamp(u() * 0.13, 36, 84), '#a8571c', V.W * 0.9);
  K.emoji('⛏️', V.W / 2 + Math.sin(V.t * 2) * 6, V.safe.top + V.H * 0.27, clamp(u() * 0.09, 30, 60), Math.sin(V.t * 4) * 0.25);
  K.button(V.W / 2, V.H * 0.86 - V.safe.bottom, clamp(u() * 0.1, 40, 64), '▶', { col: '#5bbd4e', pulse: true });
  K.drawSound();
}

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
      if (!a.roared && st > 2.1) { a.roared = true; K.roar(SP[a.id].pitch, 0.5); K.confetti(); K.sfx.fanfare(); K.say('found_' + a.id); }
    } else if (scene === 'park') {
      for (const d of park.dinos) {
        d.roarT += dt;
        if (d.pause > 0) { d.pause -= dt; continue; }
        d.walk += dt * 5; d.x += d.dir * dt * 0.035;
        if (d.x < 0.02) d.dir = 1; if (d.x > 0.98) d.dir = -1;
        if (Math.random() < dt * 0.15) d.pause = rnd(1, 3.5);
      }
    }
  },
  draw() {
    if (scene === 'title') drawTitle(); else if (scene === 'dig') drawDig(); else if (scene === 'build') drawBuild(); else if (scene === 'alive') drawAlive(); else drawPark();
    K.drawParts();
  },
  down(x, y) {
    if (scene === 'title') {
      if (K.soundHit(x, y)) return;
      K.sfx.pop(); if (S.found.length) startPark(); else { startDig(); }
    } else if (scene === 'dig') { drag = { x, y }; scratch(x, y, x, y); }
    else if (scene === 'build') {
      const L = buildLayout(build.id); let best = null, bd = 1e9;
      for (const p of build.pieces) { if (p.placed) continue; const d = dist(x, y, p.x, p.y); if (d < Math.max(L.cw * 0.5, p.pc.r * p.sc * 1.2) && d < bd) { bd = d; best = p; } }
      if (best) { drag = { p: best, x0: x, y0: y, moved: false }; K.sfx.tap(); build.idle = 0; }
    } else if (scene === 'alive') {
      if (st > 3.5) { K.sfx.pop(); startPark(); }
    } else if (scene === 'park') {
      const L = parkLayout();
      if (K.hit(x, y, L.bx, L.by, L.r)) { K.sfx.pop(); startDig(); return; }
      let best = null, bd = 1e9;
      for (const d of park.dinos) { const p = dinoPos(d, L), b = A.bounds(SP[d.id]); const dd = dist(x, y, p.x + b.cx * p.s * d.dir * 0.3, p.y - b.h * p.s * 0.45); if (dd < Math.max(60, b.w * p.s * 0.45) && dd < bd) { bd = dd; best = d; } }
      if (best) { best.roarT = 0; best.pause = 1.5; K.roar(SP[best.id].pitch, 0.45); K.say('name_' + best.id); }
    }
  },
  move(x, y) {
    if (!drag) return;
    if (scene === 'dig') { scratch(drag.x, drag.y, x, y); drag.x = x; drag.y = y; }
    else if (scene === 'build') { const p = drag.p; if (dist(x, y, drag.x0, drag.y0) > 10) drag.moved = true; p.x = x; p.y = y; build.idle = 0; }
  },
  up(x, y) {
    if (!drag) return;
    if (scene === 'build') {
      const p = drag.p, L = buildLayout(build.id), tx = L.ox + p.pc.x * L.s, ty = L.oy + p.pc.y * L.s;
      // slipper man i nærheten, smetter beinet på plass. Et kort trykk sender det også på plass.
      if (!drag.moved || dist(p.x, p.y, tx, ty) < Math.max(80, p.pc.r * L.s * 1.1)) place(p);
    }
    drag = null;
  },
});
K.setTitle(true);
DINO.game = { get scene() { return scene; }, get dig() { return dig; }, get build() { return build; }, get park() { return park; }, get st() { return st; }, S, buildLayout, parkLayout, dinoPos, startPark };
})();
