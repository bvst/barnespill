'use strict';
/* Dinoegget – velg et egg, klekk det, gi ungen riktig mat og se den vokse seg stor. */
(function () {
const K = DINO.core, A = DINO.art;
const { c, V, TAU, clamp, lerp, ease, rnd, pick, dist } = K;
const SP = DINO.SPECIES, IDS = DINO.IDS;
const KEY = 'dinoegget_v1';
const S = K.load(KEY, { grown: [] });
const FOODS = [{ id: 'blad', ch: '🌿' }, { id: 'kjott', ch: '🍖' }, { id: 'fisk', ch: '🐟' }];
const FOOD = {}; for (const f of FOODS) FOOD[f.id] = f;
const NEED = 6, TAPS = 5;

let scene = 'title', st = 0, nest = null, care = null, drag = null;
function go(s) { scene = s; st = 0; drag = null; K.setTitle(s === 'title'); }
const u = () => Math.min(V.W, V.H);

function L() {
  const trayH = clamp(V.H * 0.2, 92, 150), trayY = V.H - V.safe.bottom - trayH;
  const gy = trayY - clamp(V.H * 0.1, 30, 90), top = V.safe.top + 84;
  return { trayH, trayY, gy, top, fr: Math.min(trayH * 0.42, V.W / 8.5), cx: V.W / 2 };
}
function foodPos(i, l) { const gap = Math.min(l.fr * 3, V.W / 3.3); return { x: V.W / 2 + (i - 1) * gap, y: l.trayY + l.trayH / 2 }; }
function fit(id, l) { const b = A.bounds(SP[id]); return Math.min(V.W * 0.86 / b.w, (l.gy - l.top - 10) / b.h); }

// ---------- Egg ----------
function eggPath(s) {
  c.beginPath(); c.moveTo(0, -1.75 * s);
  c.bezierCurveTo(0.5 * s, -1.75 * s, 0.95 * s, -1.0 * s, 0.95 * s, -0.55 * s);
  c.bezierCurveTo(0.95 * s, 0.18 * s, -0.95 * s, 0.18 * s, -0.95 * s, -0.55 * s);
  c.bezierCurveTo(-0.95 * s, -1.0 * s, -0.5 * s, -1.75 * s, 0, -1.75 * s);
}
const CRACK = [[-0.95, -0.7], [-0.62, -0.95], [-0.38, -0.66], [-0.1, -0.96], [0.16, -0.68], [0.44, -0.95], [0.68, -0.7], [0.95, -0.78]];
function drawEgg(x, y, s, id, cracks, wob, half) {
  const sp = SP[id];
  c.save(); c.translate(x, y); c.rotate(wob || 0);
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(0, 0, s * 0.8, s * 0.14, 0, 0, TAU); c.fill();
  if (half) { c.beginPath(); c.moveTo(-s, 0.2 * s); for (const [px, py] of CRACK) c.lineTo(px * s * 1.02, py * s); c.lineTo(s, 0.2 * s); c.closePath(); c.clip(); }
  eggPath(s); c.fillStyle = '#fff8e6'; c.fill();
  c.save(); c.clip();
  c.fillStyle = sp.col; for (const [px, py, r] of [[-0.45, -1.15, 0.2], [0.3, -1.35, 0.16], [0.55, -0.6, 0.22], [-0.25, -0.4, 0.18], [-0.75, -0.45, 0.14], [0.1, -0.85, 0.12], [0.2, -0.05, 0.16]]) { c.beginPath(); c.arc(px * s, py * s, r * s, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-0.35 * s, -1.15 * s, 0.16 * s, 0.34 * s, 0.4, 0, TAU); c.fill();
  c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.ellipse(0.5 * s, -0.2 * s, 0.7 * s, 0.5 * s, 0, 0, TAU); c.fill();
  c.restore();
  if (cracks > 0 && !half) {
    const n = Math.min(CRACK.length - 1, Math.ceil(cracks / TAPS * (CRACK.length - 1)));
    c.strokeStyle = '#5b4a2e'; c.lineWidth = Math.max(2.5, s * 0.035); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(CRACK[i][0] * s * 0.98, CRACK[i][1] * s); c.stroke();
    for (let i = 1; i < n; i += 2) { c.beginPath(); c.moveTo(CRACK[i][0] * s, CRACK[i][1] * s); c.lineTo((CRACK[i][0] + 0.08) * s, (CRACK[i][1] - 0.22) * s); c.stroke(); }
  }
  c.restore();
}
function drawNest(x, y, s) {
  c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(x, y, s, s * 0.28, 0, 0, TAU); c.fill();
  c.strokeStyle = '#b5804a'; c.lineWidth = Math.max(3, s * 0.035); c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = s * (0.5 + (i % 4) * 0.12); c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.24); c.lineTo(x + Math.cos(a + 0.5) * r * 1.05, y + Math.sin(a + 0.9) * r * 0.26); c.stroke(); }
}
function background(l) {
  A.scene(c, V.W, V.H, l.gy, V.t, {});
  const hs = clamp(l.gy / 2600, 0.1, 0.24);
  S.grown.forEach((id, i) => { c.save(); c.translate(V.W * (0.08 + ((i * 0.37) % 0.86)), l.gy - 8 + (i % 3) * 5); c.scale(i % 2 ? -hs : hs, hs); A.draw(c, id, { t: V.t + i, blink: ((V.t + i) % 3) < 0.1 }); c.restore(); });
  const ps = clamp(l.gy / 420, 0.6, 1.3);
  A.palm(c, V.W * 0.07, l.gy + 22, ps, V.t); A.palm(c, V.W * 0.94, l.gy + 30, ps * 1.15, V.t + 1);
  A.fern(c, V.W * 0.2, l.gy + 30, ps, V.t); A.fern(c, V.W * 0.82, l.gy + 24, ps, V.t);
}

function startNest() {
  const fresh = K.shuffle(IDS.filter((id) => !S.grown.includes(id))), rest = K.shuffle(IDS.filter((id) => S.grown.includes(id)));
  nest = { eggs: K.shuffle(fresh.concat(rest).slice(0, 3)), chosen: -1, ct: 0 };
  go('nest'); K.sayAfter('pick');
}
function eggSpot(i, l) { const s = clamp(Math.min(V.W / 9, (l.gy - l.top) / 4.6), 30, 90); return { x: V.W / 2 + (i - 1) * s * 2.3, y: l.gy + s * 0.4 + (i === 1 ? s * 0.25 : 0), s }; }
function drawNestScene() {
  const l = L(); background(l);
  const e1 = eggSpot(1, l); drawNest(e1.x, e1.y + e1.s * 0.05, e1.s * 4.1);
  nest.eggs.forEach((id, i) => {
    const e = eggSpot(i, l);
    if (nest.chosen >= 0 && i !== nest.chosen) { c.globalAlpha = clamp(1 - nest.ct * 2, 0, 1); if (c.globalAlpha <= 0) return; }
    const k = nest.chosen === i ? ease(nest.ct / 0.8) : 0, big = bigEgg(l);
    drawEgg(lerp(e.x, big.x, k), lerp(e.y, big.y, k), lerp(e.s, big.s, k), id, 0, Math.sin(V.t * 3 + i * 2) * 0.06 * (1 - k));
    c.globalAlpha = 1;
  });
  if (nest.chosen < 0 && st > 4) K.emoji('👆', eggSpot(1, l).x + 20, eggSpot(1, l).y - eggSpot(1, l).s * 0.3 + Math.sin(V.t * 5) * 8, 46);
}
function bigEgg(l) { const s = clamp(Math.min(V.W / 4.5, (l.gy - l.top) / 2.5), 50, 160); return { x: V.W / 2, y: l.gy + s * 0.3, s }; }

// ---------- Stell ----------
function startCare(id) {
  care = { id, phase: 'egg', taps: 0, wob: 9, fed: 0, size: 0, mouthT: 9, shakeT: 9, happyT: 9, fly: null, pt: 0, roared: false, x: 0, walk: 0, idle: 0 };
  go('care'); K.say('tap_egg');
}
function dinoPose(l) {
  const cr = care, b = A.bounds(SP[cr.id]), s = fit(cr.id, l) * lerp(0.3, 1, cr.size);
  const ox = V.W / 2 - b.cx * s + cr.x, oy = l.gy + 14;
  const r = A.rig(SP[cr.id], { t: V.t });
  return { s, ox, oy, mx: ox + (r.hd.x + SP[cr.id].hw * 0.4) * s, my: oy + (r.hd.y + SP[cr.id].hh * 0.2) * s, cx: ox + b.cx * s, cy: oy - b.h * s / 2, rad: Math.max(70, b.w * s * 0.5) };
}
function give(foodId, x, y) {
  const cr = care, l = L(), d = dinoPose(l);
  cr.fly = { id: foodId, x, y, x0: x, y0: y, tx: d.mx, ty: d.my, k: 0 }; cr.idle = 0; K.sfx.whoosh();
}
function eat(foodId) {
  const cr = care, sp = SP[cr.id], d = dinoPose(L());
  if (foodId !== sp.diet) { cr.shakeT = 0; K.sfx.nope(); K.say('no_' + sp.diet); return; }
  cr.fed++; cr.mouthT = 0; cr.happyT = 0;
  K.sfx.chomp(); setTimeout(K.sfx.chomp, 180); setTimeout(K.sfx.chomp, 360);
  K.burst(d.mx, d.my, 8, { chars: [FOOD[foodId].ch, '💚'], size: 24, g: 400 });
  if (cr.fed >= NEED) { cr.phase = 'big'; cr.pt = 0; if (!S.grown.includes(cr.id)) { S.grown.push(cr.id); K.save(KEY, S); } }
  else if (cr.fed % 2 === 0) { K.say('grow'); K.sfx.ding(); } else K.say(cr.fed === 1 ? 'yum' : pick(['yum', 'more']));
}
function drawCare() {
  const l = L(), cr = care, sp = SP[cr.id]; background(l);
  if (cr.phase === 'egg') {
    const e = bigEgg(l); drawNest(e.x, e.y + e.s * 0.05, e.s * 1.7);
    drawEgg(e.x, e.y, e.s, cr.id, cr.taps, cr.wob < 0.5 ? Math.sin(cr.wob * 40) * 0.16 * (1 - cr.wob * 2) : Math.sin(V.t * 2) * 0.03);
    if (cr.idle > 4) K.emoji('👆', e.x + e.s * 0.3, e.y - e.s * 0.5 + Math.sin(V.t * 6) * 10, 50);
    return;
  }
  const d = dinoPose(l);
  if (cr.size < 0.2 && cr.phase === 'feed') { const e = bigEgg(l); drawNest(e.x, e.y + e.s * 0.05, e.s * 1.7); c.globalAlpha = clamp(1 - cr.size * 5, 0, 1); drawEgg(e.x, e.y, e.s, cr.id, 0, 0, true); c.globalAlpha = 1; }
  const hop = cr.happyT < 0.5 ? Math.sin(cr.happyT / 0.5 * Math.PI) * 16 : 0;
  const mouth = cr.fly && cr.fly.k > 0.4 ? 0.9 : cr.mouthT < 0.7 ? Math.abs(Math.sin(cr.mouthT * 14)) * 0.8 : (cr.phase === 'big' && cr.pt > 0.5 && cr.pt < 1.7 ? Math.sin((cr.pt - 0.5) / 1.2 * Math.PI) : 0);
  c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(d.cx, d.oy, 110 * d.s, 16 * d.s, 0, 0, TAU); c.fill();
  c.save(); c.translate(d.ox + (cr.shakeT < 0.5 ? Math.sin(cr.shakeT * 40) * 8 : 0), d.oy - hop); c.scale(d.s, d.s);
  A.draw(c, cr.id, { t: V.t, mouth, walk: cr.walk, moving: cr.phase === 'leave' ? 1 : 0, blink: (V.t % 3.1) < 0.12, happy: cr.happyT < 0.9, sad: cr.shakeT < 0.8, nod: cr.shakeT < 0.5 ? Math.sin(cr.shakeT * 30) * 0.15 : 0 });
  c.restore();
  if (cr.phase === 'feed') {
    // øverst: maten denne dinosauren spiser, og hvor mye den har fått
    const bw = Math.min(V.W - 110, NEED * 52 + 24), bx = V.W / 2 - bw / 2, by = V.safe.top + 12, cw = (bw - 24) / NEED;
    c.fillStyle = 'rgba(255,250,240,.92)'; K.rr(bx, by, bw, 56, 28); c.fill();
    for (let i = 0; i < NEED; i++) { c.globalAlpha = i < cr.fed ? 1 : 0.25; K.emoji(FOOD[sp.diet].ch, bx + 12 + (i + 0.5) * cw, by + 28, Math.min(34, cw * 0.8)); }
    c.globalAlpha = 1;
    // tankeboble når den er sulten
    if (cr.idle > 2.5 && !cr.fly) {
      const bxx = Math.min(V.W - 60, d.mx + 40), byy = Math.max(l.top + 40, d.my - 70), r = 34 + Math.sin(V.t * 3) * 2;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(bxx, byy, r, 0, TAU); c.arc(bxx - 30, byy + 34, 8, 0, TAU); c.arc(bxx - 40, byy + 50, 5, 0, TAU); c.fill();
      K.emoji(FOOD[sp.diet].ch, bxx, byy, 38);
    }
    // maten nederst
    c.fillStyle = 'rgba(255,250,240,.55)'; K.rr(8, l.trayY + 4, V.W - 16, l.trayH - 8, 26); c.fill();
    FOODS.forEach((f, i) => {
      const p = foodPos(i, l);
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(p.x, p.y, l.fr, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 3; c.stroke();
      if (!(drag && drag.f === f.id)) K.emoji(f.ch, p.x, p.y, l.fr * 1.15);
    });
    if (drag) K.emoji(FOOD[drag.f].ch, drag.x, drag.y, l.fr * 1.4);
    if (cr.idle > 7 && !drag && !cr.fly) { const i = FOODS.findIndex((f) => f.id === sp.diet), p = foodPos(i, l), k = ease((V.t * 0.5) % 1); K.emoji('👆', lerp(p.x, d.mx, k) + 14, lerp(p.y, d.my, k) + 30, 46); }
  }
  if (cr.fly) { const f = cr.fly, k = ease(f.k); K.emoji(FOOD[f.id].ch, lerp(f.x0, f.tx, k), lerp(f.y0, f.ty, k) - Math.sin(k * Math.PI) * 60, l.fr * 1.3 * (1 - k * 0.4)); }
  if (cr.phase === 'big') {
    K.title(sp.name, V.W / 2, V.safe.top + 44, clamp(u() * 0.075, 24, 50), '#2b2140', V.W - 130);
    if (cr.pt > 3) K.button(V.W / 2, l.trayY + l.trayH / 2, Math.min(l.trayH * 0.4, 56), '▶', { col: '#5bbd4e', pulse: true });
  }
}

// ---------- Forside ----------
function drawTitle() {
  const l = L(); l.gy = V.H * 0.66; A.scene(c, V.W, V.H, l.gy, V.t, {});
  A.palm(c, V.W * 0.08, l.gy + 30, clamp(V.H / 600, 0.7, 1.4), V.t); A.fern(c, V.W * 0.86, l.gy + 34, 1.2, V.t);
  const s = clamp(u() * 0.14, 50, 120), wob = Math.sin(V.t * 2.2) * (Math.sin(V.t * 0.7) > 0.3 ? 0.12 : 0.02);
  drawNest(V.W / 2, l.gy + s * 0.5, s * 1.8); drawEgg(V.W / 2, l.gy + s * 0.45, s, 'triceratops', 3, wob);
  K.title('Dinoegget', V.W / 2, V.safe.top + V.H * 0.14, clamp(u() * 0.13, 36, 84), '#2f8f46', V.W * 0.9);
  K.button(V.W / 2, V.H * 0.88 - V.safe.bottom, clamp(u() * 0.1, 40, 64), '▶', { col: '#5bbd4e', pulse: true });
  K.drawSound();
}

K.run({
  update(dt) {
    st += dt;
    if (scene === 'nest' && nest.chosen >= 0) { nest.ct += dt; if (nest.ct > 1) startCare(nest.eggs[nest.chosen]); }
    if (scene !== 'care') return;
    const cr = care; cr.wob += dt; cr.mouthT += dt; cr.shakeT += dt; cr.happyT += dt; cr.pt += dt; cr.idle += dt;
    const goal = cr.phase === 'egg' ? 0 : cr.phase === 'feed' ? cr.fed / NEED * 0.85 : 1;
    cr.size = lerp(cr.size, goal, 1 - Math.pow(0.05, dt));
    if (cr.fly) { cr.fly.k += dt * 2.2; if (cr.fly.k >= 1) { const id = cr.fly.id; cr.fly = null; eat(id); } }
    if (cr.phase === 'big' && !cr.roared && cr.pt > 0.5) { cr.roared = true; K.roar(SP[cr.id].pitch, 0.5); K.confetti(); K.sfx.fanfare(); K.say('big_' + cr.id); }
    if (cr.phase === 'leave') { cr.walk += dt * 6; cr.x += dt * V.W * 0.45; if (cr.pt > 2.6) startNest(); }
  },
  draw() { if (scene === 'title') drawTitle(); else if (scene === 'nest') drawNestScene(); else drawCare(); if (scene !== 'title') K.drawHome(); K.drawParts(); },
  down(x, y) {
    const l = L();
    if (scene === 'title') { if (K.soundHit(x, y)) return; K.sfx.pop(); K.say('hello'); startNest(); }
    else if (K.homeHit(x, y)) go('title');
    else if (scene === 'nest') {
      if (nest.chosen >= 0) return;
      nest.eggs.forEach((id, i) => { const e = eggSpot(i, l); if (nest.chosen < 0 && dist(x, y, e.x, e.y - e.s * 0.8) < e.s * 1.2) { nest.chosen = i; K.sfx.pop(); } });
    } else {
      const cr = care;
      if (cr.phase === 'egg') {
        const e = bigEgg(l); if (dist(x, y, e.x, e.y - e.s * 0.8) > e.s * 1.6) return;
        cr.taps++; cr.wob = 0; cr.idle = 0; K.sfx.crack(); K.burst(x, y, 4, { cols: ['#fff8e6', '#e8dcc0'], size: 10, sp: 160 });
        if (cr.taps >= TAPS) {
          cr.phase = 'feed'; cr.idle = 0; K.sfx.squeak(); setTimeout(() => K.roar(2.2, 0.3), 350);
          for (let i = 0; i < 16; i++) K.addPart({ x: e.x + rnd(-e.s, e.s) * 0.7, y: e.y - e.s * rnd(0.6, 1.2), vx: rnd(-260, 260), vy: rnd(-420, -120), g: 900, life: rnd(0.8, 1.4), size: rnd(12, 26), col: pick(['#fff8e6', SP[cr.id].col]), rect: true, vr: rnd(-8, 8) });
          K.say(['hatched_' + cr.id, 'hungry_' + SP[cr.id].diet]);
        }
      } else if (cr.phase === 'feed') {
        if (cr.fly) return;
        const i = FOODS.findIndex((f, i) => K.hit(x, y, foodPos(i, l).x, foodPos(i, l).y, l.fr));
        if (i >= 0) { drag = { f: FOODS[i].id, x, y, x0: x, y0: y, moved: false }; K.sfx.tap(); return; }
        const d = dinoPose(l);
        if (dist(x, y, d.cx, d.cy) < d.rad) { cr.happyT = 0; cr.idle = 0; K.roar(lerp(2.4, SP[cr.id].pitch, cr.size), 0.35); }
      } else if (cr.phase === 'big') {
        if (cr.pt > 3) { cr.phase = 'leave'; cr.pt = 0; K.sfx.pop(); K.say('bye'); }
        else { cr.happyT = 0; }
      }
    }
  },
  move(x, y) { if (drag) { drag.x = x; drag.y = y; if (dist(x, y, drag.x0, drag.y0) > 10) drag.moved = true; } },
  up(x, y) {
    if (!drag || scene !== 'care') { drag = null; return; }
    const d = dinoPose(L());
    // slipp maten på dinosauren, eller bare trykk på maten
    if (!drag.moved || dist(drag.x, drag.y, d.cx, d.cy) < d.rad * 1.25 || dist(drag.x, drag.y, d.mx, d.my) < 110) give(drag.f, drag.x, drag.y);
    drag = null;
  },
});
K.setTitle(true);
DINO.game = { get scene() { return scene; }, get nest() { return nest; }, get care() { return care; }, S, L, eggSpot, bigEgg, foodPos, dinoPose, FOODS };
})();
