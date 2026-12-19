'use strict';
/* Dinotrampen – fri lek: tramp gjennom jungelen, brøl, hopp, spis, plask i gjørme og samle dinosaurunger. */
(function () {
const K = DINO.core, A = DINO.art;
const { c, V, TAU, clamp, lerp, ease, rnd, pick, dist } = K;
const SP = DINO.SPECIES, IDS = DINO.IDS;
const KEY = 'dinotrampen_v1';
const S = K.load(KEY, { last: 'trex' });
const CH = 620, SPEED = 250, MAXF = 6;

let scene = 'title', st = 0;
let P = null, cam = 0, loose = [], followers = [], chunks = new Map(), rings = [], shake = 0;
let walkId = null, walkX = 0, told = {}, lastTalk = -99;
function go(s) { scene = s; st = 0; walkId = null; K.setTitle(s === 'title'); }
const u = () => Math.min(V.W, V.H);
function view() { const gy = V.H * 0.72, z = clamp(Math.min(V.H / 700, V.W / 620), 0.42, 1.35); return { gy, z }; }
const sx = (wx, v) => (wx - cam) * v.z, sy = (wy, v) => v.gy + wy * v.z;
function hsh(i, k) { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
// Snakker ikke for ofte: hver beskjed sies første gang, og ellers av og til.
function talk(key, force) { if (K.speaking()) return; if (!told[key] || force || (V.t - lastTalk > 14 && Math.random() < 0.5)) { told[key] = true; lastTalk = V.t; K.say(key); } }

// ---------- Verden ----------
function typeFor(i, j) {
  if (i === 0) return j ? 'puddle' : 'food';
  if (i === 1) return j ? 'rock' : 'egg';
  const r = hsh(i, j + 7);
  return r < 0.28 ? 'food' : r < 0.43 ? 'puddle' : r < 0.55 ? 'pond' : r < 0.72 ? 'rock' : r < 0.85 ? 'egg' : 'palm';
}
function chunk(i) {
  if (!chunks.has(i)) {
    const list = [];
    for (let j = 0; j < 2; j++) {
      const o = { type: typeFor(i, j), x: i * CH + 150 + j * 310 + hsh(i, j) * 110, t: 9, bites: 3, regrow: 0, nuts: 2, done: false, seed: hsh(i, j + 3) };
      if (o.type === 'rock') loose.push({ kind: 'rock', x: o.x, y: 0, vx: 0, vy: 0, rot: 0, r: 26 + o.seed * 14 }); else list.push(o);
    }
    chunks.set(i, list);
  }
  return chunks.get(i);
}
function visible(v, pad) { const out = []; const a = Math.floor((cam - pad) / CH), b = Math.floor((cam + V.W / v.z + pad) / CH); for (let i = a; i <= b; i++) for (const o of chunk(i)) out.push(o); return out; }

function start(id) {
  S.last = id; K.save(KEY, S);
  const b = A.bounds(SP[id]);
  P = { id, x: 0, y: 0, vy: 0, dir: 1, walk: 0, moving: 0, mouthT: 9, eatT: 9, roarT: 9, mud: 0, step: 0, s: clamp(300 / b.h, 0.9, 1.6), inMud: false, inPond: false };
  loose = []; followers = []; chunks = new Map(); rings = []; told = {}; lastTalk = -99;
  cam = -V.W / view().z * 0.38;
  go('play'); K.say(['name_' + id, 'go']); told.go = true; lastTalk = V.t + 6;
}
function mouthPos() { const sp = SP[P.id], r = A.rig(sp, { t: V.t }); return { x: P.x + P.dir * (r.hd.x + sp.hw * sp.snout * 0.6) * P.s, y: P.y + (r.hd.y + sp.hh * 0.2) * P.s }; }
function wburst(wx, wy, n, opt) { const v = view(); K.burst(sx(wx, v), sy(wy, v), n, opt); }

function roar() {
  if (P.roarT < 0.9) return;
  P.roarT = 0; shake = 0.45; K.roar(SP[P.id].pitch, 0.55);
  const m = mouthPos(); for (let i = 0; i < 3; i++) rings.push({ x: m.x, y: m.y, t: -i * 0.15, dir: P.dir });
  followers.forEach((f, i) => { f.hopT = -0.3 - i * 0.12; });
  setTimeout(() => { if (followers.length) K.roar(2.4, 0.25); }, 600);
  dropNuts();
}
function jump() { if (P.y < 0) return; P.vy = -820; K.sfx.whoosh(); }
function dropNuts() {
  for (const o of visible(view(), 0)) if (o.type === 'palm' && o.nuts > 0 && Math.abs(o.x - P.x) < 700) {
    o.nuts--; o.t = 0; loose.push({ kind: 'nut', x: o.x + rnd(-30, 50), y: -330, vx: rnd(-40, 40), vy: 0, rot: 0, r: 17 }); talk('nut');
  }
}
function land() {
  shake = 0.35; K.sfx.stomp(); wburst(P.x, 0, 12, { cols: ['#d8c9a0', '#bfae84'], sp: 220, size: 18, up: 80 });
  for (const l of loose) if (Math.abs(l.x - P.x) < 420 && l.y >= 0) { l.vy = -rnd(260, 420); l.vx += rnd(-60, 60); }
  for (const f of followers) f.hopT = -rnd(0, 0.2);
  if (P.inMud) { K.sfx.splash(); wburst(P.x, 0, 16, { cols: ['#7a5230', '#96683e'], sp: 380, size: 20, up: 160 }); }
  if (P.inPond) { K.sfx.splash(); wburst(P.x, 0, 16, { cols: ['#7fd0f5', '#fff'], sp: 380, size: 18, up: 160 }); }
  dropNuts();
}

function update(dt) {
  const v = view();
  // gå mot fingeren
  let want = 0;
  if (walkId != null) { const tx = cam + walkX / v.z; if (Math.abs(tx - P.x) > 50) want = tx > P.x ? 1 : -1; }
  if (want) { P.dir = want; P.x += want * SPEED * dt; P.walk += dt * 7.5; }
  P.moving = lerp(P.moving, want ? 1 : 0, 1 - Math.pow(0.001, dt));
  P.mouthT += dt; P.eatT += dt; P.roarT += dt;
  if (P.y < 0 || P.vy < 0) { P.vy += 2200 * dt; P.y += P.vy * dt; if (P.y >= 0) { P.y = 0; P.vy = 0; land(); } }
  // skritt: dunk og litt støv
  if (want && P.y >= 0) { const stp = Math.floor(P.walk / Math.PI); if (stp !== P.step) { P.step = stp; K.tone(70, 0.12, { to: 40, vol: 0.22 }); shake = Math.max(shake, 0.08); wburst(P.x - P.dir * 20, 0, 2, { cols: ['#d8c9a0'], sp: 70, size: 12, life: 0.5 }); } }
  const camGoal = P.x - V.W / v.z * (P.dir > 0 ? 0.36 : 0.64);
  cam = lerp(cam, camGoal, 1 - Math.pow(0.12, dt));
  shake = Math.max(0, shake - dt);

  // ting i verden
  const m = mouthPos();
  P.inMud = false; P.inPond = false;
  for (const o of visible(v, 200)) {
    o.t += dt;
    const dx = Math.abs(o.x - P.x);
    if (o.type === 'food') {
      if (o.bites <= 0) { o.regrow += dt; if (o.regrow > 22 && dx > 500) { o.bites = 3; o.regrow = 0; } }
      else if (Math.abs(m.x - o.x) < 75 && P.eatT > 0.55 && P.y >= 0) {
        o.bites--; o.t = 0; P.eatT = 0; P.mouthT = 0; K.sfx.chomp();
        wburst(o.x, -60, 7, { chars: [SP[P.id].diet === 'blad' ? '🍃' : SP[P.id].diet === 'fisk' ? '💦' : '✨'], size: 26, g: 500 });
        if (o.bites === 0) talk('yum');
      }
    } else if (o.type === 'puddle' && dx < 95) {
      P.inMud = true;
      if (P.y >= 0 && (o.in !== true || (want && o.t > 0.35))) { o.t = 0; K.sfx.splash(); wburst(P.x, 0, 8, { cols: ['#7a5230', '#96683e'], sp: 260, size: 16, up: 120 }); if (P.mud < 0.5) talk('mud'); P.mud = 1; }
      o.in = true;
    } else if (o.type === 'pond' && dx < 120) {
      P.inPond = true;
      if (P.y >= 0 && (o.in !== true || (want && o.t > 0.35))) { o.t = 0; K.sfx.splash(); wburst(P.x, 0, 8, { cols: ['#7fd0f5', '#c9ecff', '#fff'], sp: 260, size: 15, up: 120 }); if (P.mud > 0.5) { talk('wash'); wburst(P.x, -120, 8, { chars: ['✨', '🫧'], size: 26, g: -60 }); } P.mud = 0; }
      o.in = true;
    } else if (o.type === 'egg' && !o.done && dx < 100 && followers.length < MAXF) {
      o.done = true; o.t = 0; K.sfx.crack(); K.sfx.squeak();
      followers.push({ id: IDS[Math.floor(o.seed * IDS.length)], x: o.x, dir: 1, walk: 0, moving: 0, hopT: 0 });
      wburst(o.x, -40, 12, { cols: ['#fff8e6', '#ffe9b0'], sp: 260, size: 14, up: 100 }); talk('baby', followers.length === 1);
    } else if (o.type === 'puddle' || o.type === 'pond') o.in = false;
  }
  // løse steiner og kokosnøtter
  for (const l of loose) {
    if (l.y >= 0 && Math.abs(l.vx) < 20 && Math.abs(l.x - (P.x + P.dir * 60 * P.s)) < 45 && want && P.y >= -5) {
      l.vx = P.dir * rnd(380, 620); l.vy = -rnd(300, 480); K.sfx.stomp(); wburst(l.x, -20, 5, { chars: ['💥'], size: 26, g: 0, life: 0.5, sp: 60 }); talk('kick');
    }
    if (l.y < 0 || l.vy < 0 || Math.abs(l.vx) > 1) {
      l.vy += 1700 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vx * dt / l.r;
      if (l.y >= 0) { l.y = 0; if (l.vy > 200) { l.vy *= -0.42; K.tone(120, 0.08, { to: 60, vol: 0.15 }); } else l.vy = 0; l.vx *= Math.pow(0.12, dt) * (l.vy === 0 ? 0.985 : 1); if (Math.abs(l.vx) < 12) l.vx = 0; }
    }
  }
  // ungene følger etter i rekke
  followers.forEach((f, i) => {
    const lead = i ? followers[i - 1] : P, gap = i ? 105 : 150 * P.s, tx = lead.x - (i ? lead.dir : P.dir) * gap, d = tx - f.x;
    f.hopT += dt;
    if (Math.abs(d) > 24) { f.dir = d > 0 ? 1 : -1; f.x += f.dir * Math.min(Math.abs(d) * 3, SPEED * 1.25) * dt; f.walk += dt * 13; f.moving = 1; } else { f.moving = lerp(f.moving, 0, 0.2); f.dir = P.dir; }
  });
  for (const r of rings) r.t += dt; rings = rings.filter((r) => r.t < 0.8);
}

// ---------- Tegning ----------
function drawObj(o) {
  const diet = SP[P.id].diet, wob = o.t < 0.4 ? Math.sin(o.t * 40) * 0.08 * (1 - o.t / 0.4) : 0;
  c.save(); c.translate(o.x, 0);
  if (o.type === 'food') {
    if (diet === 'blad') {
      c.rotate(wob); c.strokeStyle = '#7a4a22'; c.lineWidth = 12; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -70); c.moveTo(0, -40); c.lineTo(-34, -80); c.moveTo(0, -50); c.lineTo(36, -88); c.stroke();
      const blobs = [[-40, -92, 40], [38, -100, 42], [0, -128, 46]];
      for (let i = 0; i < o.bites; i++) { const [x, y, r] = blobs[i]; c.fillStyle = i % 2 ? '#3f9b4b' : '#56b85a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 0.6, y + r * 0.3, r * 0.7, 0, TAU); c.arc(x - r * 0.6, y + r * 0.3, r * 0.7, 0, TAU); c.fill();
        c.fillStyle = '#ff5c6c'; c.beginPath(); c.arc(x - 10, y + 6, 7, 0, TAU); c.arc(x + 16, y - 8, 7, 0, TAU); c.fill(); }
    } else if (diet === 'kjott') {
      c.fillStyle = '#b08968'; c.beginPath(); c.ellipse(0, -4, 60, 12, 0, 0, TAU); c.fill();
      c.font = '54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < o.bites; i++) c.fillText('🍖', (i - 1) * 40, -34 - (i === 1 ? 14 : 0));
    } else {
      c.fillStyle = '#5fb8e8'; c.beginPath(); c.ellipse(0, 4, 95, 18, 0, 0, TAU); c.fill();
      c.fillStyle = '#9ad7f5'; c.beginPath(); c.ellipse(-10, 2, 60, 9, 0, 0, TAU); c.fill();
      c.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < o.bites; i++) { const k = (V.t * 0.8 + i / 3 + o.seed) % 1; c.fillText('🐟', (i - 1) * 55, -Math.sin(k * Math.PI) * 70 - 6); }
    }
  } else if (o.type === 'puddle') {
    c.fillStyle = '#7a5230'; c.beginPath(); c.ellipse(0, 6, 115, 20, 0, 0, TAU); c.fill();
    c.fillStyle = '#96683e'; c.beginPath(); c.ellipse(-20, 3, 70, 9, 0, 0, TAU); c.fill();
    c.fillStyle = '#5e3d20'; c.beginPath(); c.arc(50, 6, 7, 0, TAU); c.arc(-70, 9, 5, 0, TAU); c.fill();
  } else if (o.type === 'pond') {
    c.fillStyle = '#5fb8e8'; c.beginPath(); c.ellipse(0, 6, 140, 22, 0, 0, TAU); c.fill();
    c.fillStyle = '#9ad7f5'; c.beginPath(); c.ellipse(-30 + Math.sin(V.t * 2 + o.seed * 9) * 12, 3, 80, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#3f9b4b'; c.beginPath(); c.ellipse(80, 4, 20, 7, 0, 0.4, TAU); c.fill();
  } else if (o.type === 'egg') {
    c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(0, 0, 58, 15, 0, 0, TAU); c.fill();
    if (!o.done) { c.rotate(Math.sin(V.t * 5 + o.seed * 9) * 0.1); c.fillStyle = '#fff8e6'; c.beginPath(); c.ellipse(0, -34, 28, 38, 0, 0, TAU); c.fill();
      c.fillStyle = SP[IDS[Math.floor(o.seed * IDS.length)]].col; for (const [x, y, r] of [[-10, -46, 8], [12, -30, 9], [-6, -18, 6]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
    else { c.fillStyle = '#fff8e6'; c.beginPath(); c.moveTo(-28, -22); c.lineTo(-16, -34); c.lineTo(-4, -22); c.lineTo(8, -36); c.lineTo(20, -22); c.lineTo(28, -30); c.lineTo(26, -4); c.lineTo(-26, -4); c.closePath(); c.fill(); }
  }
  c.restore();
  if (o.type === 'palm') {
    A.palm(c, o.x, 4, 2.6, V.t + (o.t < 0.5 ? Math.sin(o.t * 40) * 2 : 0));
    c.fillStyle = '#7a4a22'; for (let i = 0; i < o.nuts; i++) { c.beginPath(); c.arc(o.x - 18 + i * 34, -338 + (i % 2) * 10, 17, 0, TAU); c.fill(); }
  }
}
function drawPlay() {
  const v = view();
  c.save(); if (shake > 0) c.translate(rnd(-1, 1) * shake * 16, rnd(-1, 1) * shake * 16);
  A.scene(c, V.W, V.H, v.gy, V.t, { cam: cam * v.z });
  // sti
  c.fillStyle = '#d8c9a0'; c.fillRect(0, v.gy - 6 * v.z, V.W, 30 * v.z);
  c.fillStyle = '#c9b88c'; for (let i = Math.floor(cam / 90); i * 90 < cam + V.W / v.z + 90; i++) { c.beginPath(); c.ellipse(sx(i * 90 + hsh(i, 1) * 50, v), v.gy + (6 + hsh(i, 2) * 12) * v.z, 14 * v.z, 4 * v.z, 0, 0, TAU); c.fill(); }
  // bakgrunn: bregner og palmer litt lenger unna
  for (let i = Math.floor(cam * 0.6 / 260) - 1; i * 260 < cam * 0.6 + V.W / v.z + 260; i++) {
    const x = (i * 260 + hsh(i, 5) * 160 - cam * 0.6) * v.z, y = v.gy - 16 * v.z;
    if (hsh(i, 6) < 0.4) A.palm(c, x, y, 1.1 * v.z, V.t + i); else A.fern(c, x, y, 1.6 * v.z, V.t);
  }
  c.save(); c.translate(-cam * v.z, v.gy); c.scale(v.z, v.z);
  const vis = visible(v, 300);
  for (const o of vis) drawObj(o);
  for (const l of loose) {
    if (l.x < cam - 200 || l.x > cam + V.W / v.z + 200) continue;
    c.save(); c.translate(l.x, l.y - l.r * 0.85); c.rotate(l.rot);
    if (l.kind === 'rock') A.rock(c, 0, l.r * 0.85, l.r, '#9a9aa6'); else { c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(0, 0, l.r, 0, TAU); c.fill(); c.fillStyle = '#5a3414'; c.beginPath(); c.arc(-5, -4, 3, 0, TAU); c.arc(5, -4, 3, 0, TAU); c.arc(0, 4, 3, 0, TAU); c.fill(); }
    c.restore();
  }
  for (let i = followers.length - 1; i >= 0; i--) {
    const f = followers[i], hop = f.hopT > 0 && f.hopT < 0.45 ? Math.sin(f.hopT / 0.45 * Math.PI) * 60 : 0, fs = 0.42 * Math.min(1, 190 / A.bounds(SP[f.id]).h + 0.3);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(f.x, 2, 44, 8, 0, 0, TAU); c.fill();
    c.save(); c.translate(f.x, -hop); c.scale(fs * f.dir, fs); A.draw(c, f.id, { t: V.t + i, walk: f.walk, moving: f.moving, mouth: hop > 0 ? 0.8 : 0, happy: hop > 0, blink: ((V.t + i) % 2.7) < 0.1 }); c.restore();
  }
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(P.x, 3, 110 * P.s * (1 + P.y / 900), 14 * P.s, 0, 0, TAU); c.fill();
  const mouth = P.roarT < 1 ? Math.sin(P.roarT * Math.PI) : P.mouthT < 0.5 ? Math.abs(Math.sin(P.mouthT * 16)) * 0.8 : 0;
  c.save(); c.translate(P.x, P.y); c.scale(P.s * P.dir, P.s);
  A.draw(c, P.id, { t: V.t, walk: P.walk, moving: P.moving, mouth, mud: P.mud, blink: (V.t % 3.3) < 0.12, happy: P.mouthT < 0.8 && P.roarT > 1, nod: P.mouthT < 0.5 ? 0.15 : 0 });
  c.restore();
  for (const r of rings) { if (r.t < 0) continue; c.globalAlpha = 1 - r.t / 0.8; c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(r.x, r.y, 30 + r.t * 260, r.dir > 0 ? -0.7 : Math.PI - 0.7, r.dir > 0 ? 0.7 : Math.PI + 0.7); c.stroke(); }
  c.globalAlpha = 1;
  // bregner foran
  for (let i = Math.floor(cam / 470) - 1; i * 470 < cam + V.W / v.z + 470; i++) A.fern(c, i * 470 + hsh(i, 9) * 260, 95 + hsh(i, 4) * 50, 1.9, V.t);
  c.restore(); c.restore();
  const B = btns();
  K.button(B.roar.x, B.roar.y, B.r, '🦖', { col: '#ff8a4c', down: P.roarT < 0.2 });
  K.button(B.jump.x, B.jump.y, B.r, '🦘', { col: '#4fc3f7', down: P.y < 0 });
  K.button(B.home.x, B.home.y, B.hr, '🏠', { col: '#fffaf0' });
  if (st > 3 && st < 9 && walkId == null && Math.abs(P.x) < 5) K.emoji('👉', V.W * 0.78 + Math.sin(V.t * 4) * 12, v.gy - 60 * v.z, 54);
}
function btns() {
  const r = clamp(u() * 0.095, 38, 62), y = V.H - V.safe.bottom - r - 14;
  return { r, hr: 24, roar: { x: V.W - V.safe.right - r - 16, y }, jump: { x: V.safe.left + r + 16, y }, home: { x: V.safe.left + 36, y: V.safe.top + 36 } };
}

// ---------- Velg dinosaur ----------
function cards() {
  const top = V.safe.top + clamp(V.H * 0.16, 70, 120), aw = V.W - 24, ah = V.H - top - V.safe.bottom - 12;
  const cols = aw > ah * 1.3 ? 4 : 2, rows = 8 / cols, cw = aw / cols, ch = ah / rows;
  return IDS.map((id, i) => ({ id, x: 12 + (i % cols) * cw, y: top + Math.floor(i / cols) * ch, w: cw, h: ch }));
}
function drawPick() {
  A.scene(c, V.W, V.H, V.H * 0.2, V.t, { volcano: false });
  K.title('Velg dinosaur', V.W / 2, V.safe.top + clamp(V.H * 0.08, 36, 60), clamp(u() * 0.08, 26, 52), '#2f6b2a', V.W * 0.8);
  for (const k of cards()) {
    const sp = SP[k.id], b = A.bounds(sp), s = Math.min((k.w - 30) / b.w, (k.h - 34) / b.h);
    c.fillStyle = k.id === S.last ? '#fff3c4' : '#fffaf0'; K.rr(k.x + 6, k.y + 6, k.w - 12, k.h - 12, 22); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(k.x + k.w / 2 - b.cx * s, k.y + k.h / 2 + b.h * s / 2); c.scale(s, s); A.draw(c, k.id, { t: V.t + k.x, blink: ((V.t + k.x) % 3) < 0.1 }); c.restore();
  }
}
function drawTitle() {
  const gy = V.H * 0.68; A.scene(c, V.W, V.H, gy, V.t, { cam: V.t * 30 });
  A.palm(c, V.W * 0.1, gy + 30, clamp(V.H / 500, 0.8, 1.6), V.t);
  const b = A.bounds(SP.trex), s = Math.min(V.W * 0.6 / b.w, V.H * 0.34 / b.h);
  c.save(); c.translate(V.W / 2 - b.cx * s, gy + 24 - Math.abs(Math.sin(V.t * 3.75)) * 6); c.scale(s, s); A.draw(c, 'trex', { t: V.t, walk: V.t * 7.5, moving: 1, mouth: (V.t % 4) < 0.8 ? Math.sin((V.t % 4) / 0.8 * Math.PI) : 0 }); c.restore();
  K.title('Dinotrampen', V.W / 2, V.safe.top + V.H * 0.14, clamp(u() * 0.13, 36, 84), '#2f6b2a', V.W * 0.9);
  K.button(V.W / 2, V.H * 0.88 - V.safe.bottom, clamp(u() * 0.1, 40, 64), '▶', { col: '#5bbd4e', pulse: true });
  K.drawSound();
}

K.run({
  update(dt) { st += dt; if (scene === 'play') update(dt); },
  draw() { if (scene === 'title') drawTitle(); else if (scene === 'pick') { drawPick(); K.drawHome(); } else drawPlay(); K.drawParts(); },
  down(x, y, id) {
    if (scene === 'title') { if (K.soundHit(x, y)) return; K.sfx.pop(); go('pick'); K.say('pick'); }
    else if (scene === 'pick') { if (K.homeHit(x, y)) return go('title'); const k = cards().find((k) => x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h); if (k) { K.sfx.pop(); start(k.id); } }
    else {
      const B = btns();
      if (K.hit(x, y, B.roar.x, B.roar.y, B.r)) return roar();
      if (K.hit(x, y, B.jump.x, B.jump.y, B.r)) return jump();
      if (K.hit(x, y, B.home.x, B.home.y, B.hr)) { K.sfx.pop(); go('pick'); K.say('pick'); return; }
      const v = view(), wx = cam + x / v.z, wy = (y - v.gy) / v.z;
      // trykk på dinosauren: brøl
      if (Math.abs(wx - P.x) < 90 * P.s && wy < 0 && wy > -A.bounds(SP[P.id]).h * P.s) roar();
      walkId = id; walkX = x;
    }
  },
  move(x, y, id) { if (id === walkId) walkX = x; },
  up(x, y, id) { if (id === walkId) walkId = null; },
});
K.setTitle(true);
DINO.game = { get scene() { return scene; }, get P() { return P; }, get followers() { return followers; }, get loose() { return loose; }, get cam() { return cam; }, btns, cards, view, start, chunk };
})();
