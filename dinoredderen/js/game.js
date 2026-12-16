'use strict';
/* Dinoredderen – hjelp dinosaurungene hjem til mamma: bygg broer, flytt steiner og vekk den som sover i veien. */
(function () {
const K = DINO.core, A = DINO.art;
const { c, V, TAU, clamp, lerp, ease, rnd, pick, dist } = K;
const SP = DINO.SPECIES, IDS = DINO.IDS;
const KEY = 'dinoredderen_v1';
const S = K.load(KEY, { level: 0 });
const FRONT = 105;            // hvor langt foran stien løse ting ligger
// De første brettene lærer bort én ting om gangen. Etterpå lages brettene tilfeldig.
// g = hull, b = stor stein på stien, s = en som sover. Tallet er antall unger.
const LEVELS = [['g', 1], ['b', 1], ['s', 1], ['bg', 1], ['gs', 2], ['gbg', 2], ['sbg', 2], ['gsg', 3]];

let scene = 'title', st = 0, Lv = null, cam = 0, drag = null, shake = 0, told = {};
function go(s) { scene = s; st = 0; drag = null; K.setTitle(s === 'title'); }
const u = () => Math.min(V.W, V.H);
function view() { const z = clamp(Math.min(V.H / 520, V.W / 430), 0.45, 1.35); return { z, gy: V.H * 0.62, vw: V.W / z }; }
const wx = (x, v) => cam + x / v.z, wy = (y, v) => (y - v.gy) / v.z;

function startLevel() {
  const n = S.level, def = n < LEVELS.length ? LEVELS[n] : [K.shuffle(['g', 'b', 's', 'g']).slice(0, 3).join(''), 1 + (n % 3)];
  const id = IDS[n % IDS.length], b = A.bounds(SP[id]), ms = clamp(250 / b.h, 0.8, 1.5);
  const obs = [], pieces = [];
  let rocks = 0;
  def[0].split('').forEach((ch, i) => {
    const x = 430 + i * 400;
    if (ch === 'g') { obs.push({ type: 'gap', x, w: 150, solved: false, fill: null }); if (rocks > 0) rocks--; else pieces.push({ kind: 'log', x: x - 165, y: FRONT, r: 80, slot: null, t: 9 }); }
    else if (ch === 'b') { pieces.push({ kind: 'rock', x, y: 0, r: 52, slot: null, t: 9, onPath: true }); rocks++; }
    else { const sid = pick(['ankylosaurus', 'stegosaurus', 'triceratops'].filter((q) => q !== id)); obs.push({ type: 'sleeper', x, id: sid, taps: 0, solved: false, t: 9, k: 0 }); }
  });
  const mumX = 430 + obs.length * 0 + def[0].length * 400 + 130;
  const babies = []; for (let i = 0; i < def[1]; i++) babies.push({ x: 150 - i * 95, walk: 0, moving: 0, hopT: 9, wait: 0 });
  Lv = { id, ms, bs: ms * 0.36, obs, pieces, babies, mumX, len: mumX + 220, state: 'walk', t: 0, said: false, rumble: 6, hearts: 0, waitFor: null };
  cam = 0; told = {}; go('play');
  if (n === 0) K.say('hello');
  K.sfx.rumble(); shake = 0.6;
}
// Det som stopper ungen akkurat nå, og hvor den må stoppe.
function blocker(x) {
  let best = null;
  for (const o of Lv.obs) { if (o.solved) continue; const stop = o.type === 'gap' ? o.x - o.w / 2 - 45 : o.x - 175; if (o.x > x - 20 && (!best || stop < best.stop)) best = { o, stop, type: o.type }; }
  for (const p of Lv.pieces) { if (p.kind !== 'rock' || !p.onPath || (drag && drag.p === p)) continue; const stop = p.x - 105; if (p.x > x - 20 && (!best || stop < best.stop)) best = { o: p, stop, type: 'boulder' }; }
  return best;
}
function freeGap(x) { let best = null; for (const o of Lv.obs) if (o.type === 'gap' && !o.fill && (!best || Math.abs(o.x - x) < Math.abs(best.x - x))) best = o; return best; }
function placeIn(p, g) {
  p.slot = g; p.onPath = false; g.fill = p; g.solved = true; p.t = 0; p.tx = g.x; p.ty = p.kind === 'log' ? -6 : 30;
  K.sfx.snap(); K.sfx.ding(); K.say(p.kind === 'log' ? 'bridge' : 'fixed');
  const v = view(); K.burst((g.x - cam) * v.z, v.gy, 12, { chars: ['✨', '⭐'], size: 28, g: 200 });
}
function dropPiece(p, tap) {
  const g = freeGap(p.x);
  if (g && (tap || (Math.abs(p.x - g.x) < 140 && Math.abs(p.y) < 150))) return placeIn(p, g);
  // ellers legger den seg i gresset foran stien
  const was = p.onPath; p.onPath = false; p.tx = clamp(p.x + (tap ? -60 : 0), 60, Lv.len - 60); p.ty = FRONT; p.t = 0;
  if (was) { K.sfx.stomp(); K.say('fixed'); }
}

function update(dt) {
  const v = view(), L = Lv; L.t += dt; shake = Math.max(0, shake - dt);
  L.rumble -= dt; if (L.rumble < 0 && L.state === 'walk') { L.rumble = rnd(14, 24); K.sfx.rumble(); shake = 0.5; }
  for (const p of L.pieces) { p.t += dt; if (drag && drag.p === p) continue; if (p.tx != null) { const k = 1 - Math.pow(0.0008, dt); p.x = lerp(p.x, p.tx, k); p.y = lerp(p.y, p.ty, k); } }
  for (const o of L.obs) if (o.type === 'sleeper') { o.t += dt; if (o.taps >= 3) { o.k = Math.min(1, o.k + dt * 0.8); if (o.k > 0.6) o.solved = true; } }
  const lead = L.babies[0];
  if (L.state === 'walk') {
    const b = blocker(lead.x), goal = Math.min(b ? b.stop : 1e9, L.mumX - 150 * L.ms);
    L.babies.forEach((bb, i) => {
      bb.hopT += dt;
      const tx = i ? L.babies[i - 1].x - 95 : goal, d = tx - bb.x;
      if (d > 4) { bb.x += Math.min(d * 4, 125) * dt; bb.walk += dt * 12; bb.moving = 1; bb.wait = 0; } else { bb.moving = lerp(bb.moving, 0, 0.2); bb.wait += dt; }
    });
    L.waitFor = b && lead.x >= b.stop - 6 ? b : null;
    // Ligger stokken eller steinen igjen langt bak, ruller den etter, så den alltid er å se ved hullet.
    if (L.waitFor && L.waitFor.type === 'gap' && lead.wait > 0.8) {
      const g = L.waitFor.o, free = L.pieces.filter((p) => !p.slot && !p.onPath && !(drag && drag.p === p)), near = Math.min(v.vw * 0.42, 300);
      if (free.length && !free.some((p) => Math.abs((p.tx == null ? p.x : p.tx) - g.x) < near)) { const p = free.sort((a, b2) => Math.abs(a.x - g.x) - Math.abs(b2.x - g.x))[0]; p.tx = g.x - Math.min(175, near * 0.8); p.ty = FRONT; K.sfx.whoosh(); }
    }
    if (L.waitFor && lead.wait > 0.5) {
      const key = L.waitFor.type === 'gap' ? (L.pieces.some((p) => p.kind === 'log' && !p.slot) ? 'gap' : 'gap_rock') : L.waitFor.type;
      if (!told[key] && !K.speaking()) { told[key] = true; K.say(key); K.sfx.squeak(); }
    }
    if (!b && lead.x >= L.mumX - 150 * L.ms - 6 && L.babies.every((bb) => bb.moving < 0.5)) {
      L.state = 'home'; L.t = 0; K.roar(SP[L.id].pitch, 0.45); K.confetti(); K.sfx.fanfare(); K.say(L.babies.length > 1 ? 'home_all' : 'home');
      L.babies.forEach((bb, i) => { bb.hopT = -i * 0.15; });
    }
  } else {
    for (const bb of L.babies) { bb.hopT += dt; if (bb.hopT > 0.9) bb.hopT = 0; }
    L.hearts -= dt; if (L.hearts < 0) { L.hearts = 0.3; K.burst((L.mumX - 80 - cam) * v.z, v.gy - 190 * v.z, 1, { chars: ['❤️', '💛', '💚'], size: 34, g: -160, sp: 70, life: 1.6 }); }
  }
  const goal = v.vw >= L.len ? (L.len - v.vw) / 2 : clamp(lead.x - v.vw * 0.3, 0, L.len - v.vw);
  cam = lerp(cam, goal, 1 - Math.pow(0.05, dt));
}

// ---------- Tegning ----------
function drawPiece(p) {
  const pop = 1 + Math.max(0, 0.3 - p.t) * Math.sin(p.t * 22) * 0.4, held = drag && drag.p === p;
  c.save(); c.translate(p.x, p.y); c.scale(pop * (held ? 1.12 : 1), pop * (held ? 1.12 : 1));
  if (!p.slot) { c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(0, held ? 40 : 6, p.r * 0.95, 11, 0, 0, TAU); c.fill(); }
  if (p.kind === 'log') {
    const w = p.slot ? 190 : 165, h = 36;
    c.fillStyle = '#8a5a34'; K.rr(-w / 2, -h, w, h, 16); c.fill();
    c.fillStyle = '#a06a3c'; K.rr(-w / 2 + 6, -h + 5, w - 12, 9, 5); c.fill();
    c.fillStyle = '#d9b382'; c.beginPath(); c.ellipse(w / 2 - 6, -h / 2, 9, h / 2, 0, 0, TAU); c.fill();
    c.strokeStyle = '#b08455'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(w / 2 - 6, -h / 2, 4.5, h / 4, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.lineCap = 'round'; for (const x of [-w * 0.25, w * 0.05]) { c.beginPath(); c.moveTo(x, -h + 14); c.lineTo(x + 22, -h + 14); c.stroke(); }
  } else A.rock(c, 0, 4, p.slot ? 74 : p.r, '#9a9aa6');
  c.restore();
}
function bubble(x, y, ch) {
  const r = 30 + Math.sin(V.t * 3) * 2;
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x - 24, y + 32, 7, 0, TAU); c.arc(x - 32, y + 46, 4, 0, TAU); c.fill();
  K.emoji(ch, x, y, 34);
}
function drawPlay() {
  const v = view(), L = Lv, sp = SP[L.id];
  c.save(); if (shake > 0) c.translate(rnd(-1, 1) * shake * 10, rnd(-1, 1) * shake * 10);
  A.scene(c, V.W, V.H, v.gy, V.t, { cam: cam * v.z * 0.4, glow: true, sky0: '#f7b267', sky1: '#ffe9c4', hill: '#b7d98a' });
  for (let i = -1; i * 300 < L.len + 300; i++) { const x = (i * 300 + (i * 97 % 130) - cam * 0.7) * v.z; if (i % 3) A.fern(c, x, v.gy - 12 * v.z, 1.5 * v.z, V.t); else A.palm(c, x, v.gy - 10 * v.z, 1.2 * v.z, V.t + i); }
  c.save(); c.translate(-cam * v.z, v.gy); c.scale(v.z, v.z);
  // sti og elver
  c.fillStyle = '#e3d3a6'; c.fillRect(-400, -8, L.len + 800, 44);
  c.fillStyle = '#d2c08d'; for (let i = 0; i * 80 < L.len; i++) { c.beginPath(); c.ellipse(i * 80 + (i * 37 % 50), 8 + (i * 13 % 20), 13, 4, 0, 0, TAU); c.fill(); }
  for (const o of L.obs) if (o.type === 'gap') {
    c.fillStyle = '#4fa8dc'; c.beginPath(); c.moveTo(o.x - o.w / 2 + 20, -70); c.lineTo(o.x + o.w / 2 - 20, -70); c.lineTo(o.x + o.w / 2 + 40, 400); c.lineTo(o.x - o.w / 2 - 40, 400); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const y = -40 + ((V.t * 40 + i * 70) % 330), x = o.x + Math.sin(i * 2.3) * o.w * 0.28; c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x + 16, y); c.stroke(); }
  }
  for (const p of L.pieces) if (p.slot) drawPiece(p);
  // den som sover i veien
  for (const o of L.obs) if (o.type === 'sleeper') {
    const k = ease(o.k), s = lerp(0.82, 0.55, k), wob = o.t < 0.4 ? Math.sin(o.t * 40) * 6 * (1 - o.t / 0.4) : 0;
    c.save(); c.translate(o.x + wob + k * 60, 6 - k * 105); c.scale(-s, s);
    A.draw(c, o.id, { t: o.taps >= 3 ? V.t : V.t * 0.4, blink: o.taps < 3, mouth: o.taps >= 3 && o.k < 0.5 ? Math.sin(o.k * 2 * Math.PI) : 0, walk: o.k * 14, moving: o.k > 0 && o.k < 1 ? 1 : 0 });
    c.restore();
    if (o.taps < 3) for (let i = 0; i < 3; i++) { const q = (V.t * 0.5 + i / 3) % 1; c.globalAlpha = 1 - q; K.text('z', o.x - 90 - q * 30 + Math.sin(q * 6) * 8, -110 - q * 80, 26 + q * 22, '#fff', { stroke: 'rgba(60,60,120,.5)' }); }
    c.globalAlpha = 1;
  }
  // mamma
  const home = L.state === 'home';
  c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(L.mumX, 6, 120 * L.ms, 14, 0, 0, TAU); c.fill();
  c.save(); c.translate(L.mumX + 40 * L.ms, 4); c.scale(-L.ms, L.ms);
  A.draw(c, L.id, { t: V.t, blink: (V.t % 3.4) < 0.12, happy: home, sad: !home && (V.t % 6) < 3, mouth: home && L.t < 1 ? Math.sin(L.t * Math.PI) : 0, nod: home ? 0.25 + Math.sin(V.t * 3) * 0.08 : 0 });
  c.restore();
  if (!home && (V.t % 7) < 2.5) bubble(L.mumX - 130 * L.ms, -A.bounds(sp).h * L.ms - 10, '💕');
  // ungene
  for (let i = L.babies.length - 1; i >= 0; i--) {
    const bb = L.babies[i], hop = bb.hopT > 0 && bb.hopT < 0.45 ? Math.sin(bb.hopT / 0.45 * Math.PI) * 46 : 0, waiting = !home && i === 0 && L.waitFor && bb.wait > 0.5;
    c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.ellipse(bb.x, 5, 44, 7, 0, 0, TAU); c.fill();
    c.save(); c.translate(bb.x, 4 - hop); c.scale(L.bs, L.bs);
    A.draw(c, L.id, { t: V.t + i, walk: bb.walk, moving: bb.moving, blink: ((V.t + i * 0.7) % 2.9) < 0.1, happy: home || hop > 0, sad: waiting, mouth: hop > 0 ? 0.7 : 0 });
    c.restore();
    if (waiting) { const w = L.waitFor; bubble(bb.x + 70, -A.bounds(sp).h * L.bs - 50, w.type === 'gap' ? (L.pieces.some((p) => p.kind === 'log' && !p.slot) ? '🪵' : '🪨') : w.type === 'sleeper' ? '⏰' : '👋'); }
  }
  for (const p of L.pieces) if (!p.slot && !(drag && drag.p === p)) drawPiece(p);
  // pekefinger som viser hva man kan gjøre
  if (L.state === 'walk' && L.waitFor && L.babies[0].wait > 4 && !drag) {
    const w = L.waitFor, k = ease((V.t * 0.5) % 1);
    if (w.type === 'sleeper') K.emoji('👆', w.o.x + 10, -70 + Math.sin(V.t * 6) * 12, 56);
    else { const p = w.type === 'boulder' ? w.o : L.pieces.filter((q) => !q.slot).sort((a, b2) => Math.abs(a.x - w.o.x) - Math.abs(b2.x - w.o.x))[0]; const g = w.type === 'gap' ? w.o : freeGap(p.x);
      if (p) K.emoji('👆', lerp(p.x, g ? g.x : p.x - 40, k) + 14, lerp(p.y, g ? 0 : FRONT, k) + 20, 56); }
  }
  if (drag) drawPiece(drag.p);
  for (let i = 0; i * 520 < L.len + 520; i++) A.fern(c, i * 520 - 140 + (i * 71 % 90), 230 + (i * 31 % 40), 1.8, V.t);
  c.restore(); c.restore();
  K.button(V.safe.left + 36, V.safe.top + 36, 24, '🏠', { col: '#fffaf0' });
  // hvor mange unger som skal hjem
  const n = L.babies.length; for (let i = 0; i < n; i++) { c.globalAlpha = home ? 1 : 0.35; K.emoji('❤️', V.W / 2 + (i - (n - 1) / 2) * 44, V.safe.top + 36, 34); } c.globalAlpha = 1;
  if (home && L.t > 2.6) K.button(V.W / 2, V.H - V.safe.bottom - clamp(u() * 0.12, 54, 86), clamp(u() * 0.09, 38, 58), '▶', { col: '#5bbd4e', pulse: true });
}
function drawTitle() {
  const gy = V.H * 0.66; A.scene(c, V.W, V.H, gy, V.t, { glow: true, sky0: '#f7b267', sky1: '#ffe9c4', hill: '#b7d98a' });
  const b = A.bounds(SP.triceratops), s = Math.min(V.W * 0.42 / b.w, V.H * 0.26 / b.h);
  c.save(); c.translate(V.W * 0.62 - b.cx * s, gy + 26); c.scale(-s, s); A.draw(c, 'triceratops', { t: V.t, happy: true }); c.restore();
  c.save(); c.translate(V.W * 0.3, gy + 30 - Math.abs(Math.sin(V.t * 4)) * 10); c.scale(s * 0.4, s * 0.4); A.draw(c, 'triceratops', { t: V.t, walk: V.t * 12, moving: 1, happy: true }); c.restore();
  K.emoji('❤️', V.W * 0.45, gy - b.h * s * 0.6 + Math.sin(V.t * 3) * 8, clamp(u() * 0.07, 26, 48));
  K.title('Dinoredderen', V.W / 2, V.safe.top + V.H * 0.14, clamp(u() * 0.13, 36, 84), '#c2502a', V.W * 0.9);
  K.button(V.W / 2, V.H * 0.88 - V.safe.bottom, clamp(u() * 0.1, 40, 64), '▶', { col: '#5bbd4e', pulse: true });
  K.drawSound();
}

K.run({
  update(dt) { st += dt; if (scene === 'play') update(dt); },
  draw() { if (scene === 'title') drawTitle(); else drawPlay(); K.drawParts(); },
  down(x, y) {
    if (scene === 'title') { if (K.soundHit(x, y)) return; K.sfx.pop(); startLevel(); return; }
    const v = view(), L = Lv, X = wx(x, v), Y = wy(y, v);
    if (K.hit(x, y, V.safe.left + 36, V.safe.top + 36, 24)) { K.sfx.pop(); K.stopVoice(); go('title'); return; }
    if (L.state === 'home') { if (L.t > 2.6) { S.level++; K.save(KEY, S); K.sfx.pop(); startLevel(); } return; }
    let best = null, bd = 1e9;
    for (const p of L.pieces) { if (p.slot) continue; const d = dist(X, Y, p.x, p.y - (p.kind === 'rock' ? p.r * 0.5 : 18)); if (d < Math.max(p.r * 1.3, 60 / v.z) && d < bd) { bd = d; best = p; } }
    if (best) { drag = { p: best, dx: best.x - X, dy: best.y - Y, x0: x, y0: y, moved: false }; best.tx = null; K.sfx.tap(); return; }
    for (const o of L.obs) if (o.type === 'sleeper' && o.taps < 3 && Math.abs(X - o.x) < 150 && Y > -200 && Y < 60) {
      o.taps++; o.t = 0; K.sfx.pop(); K.burst(x, y, 5, { chars: ['💤', '⭐'], size: 26, g: 100 });
      if (o.taps >= 3) { K.roar(SP[o.id].pitch * 1.2, 0.4); K.say('awake'); }
      return;
    }
    for (const bb of L.babies) if (dist(X, Y, bb.x, -40) < 70) { bb.hopT = 0; K.roar(2.3, 0.3); return; }
    if (Math.abs(X - L.mumX) < 130 * L.ms && Y < 20 && Y > -300 * L.ms) K.roar(SP[L.id].pitch, 0.4);
  },
  move(x, y) {
    if (!drag) return; const v = view();
    if (dist(x, y, drag.x0, drag.y0) > 10) drag.moved = true;
    drag.p.x = wx(x, v) + drag.dx; drag.p.y = wy(y, v) + drag.dy;
  },
  up() { if (!drag) return; const p = drag.p, tap = !drag.moved; drag = null; dropPiece(p, tap); },
});
K.setTitle(true);
DINO.game = { get scene() { return scene; }, get L() { return Lv; }, get cam() { return cam; }, S, view, startLevel, LEVELS };
})();
