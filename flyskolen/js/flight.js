'use strict';
/* Flyskolen – flyturen: gi gass, lett, styr opp og ned, fang stjerner og land på neste flyplass.
   Flyet kan aldri krasje: gjør man noe feil, spretter det mykt opp igjen, og stemmen forklarer hvorfor. */
(function () {
const U = FLY.ui, A = FLY.audio, ART = FLY.art;
const { c, V, text, button, clamp, lerp, rnd } = U;
const { ell, rr, hash, TAU } = ART;

let f = null;
const said = {};            // når hver setning sist ble sagt (for å ikke mase)
function tip(key) { if (f.told[key] || A.speaking()) return false; f.told[key] = true; A.sayAfter(key); return true; }   // småtips: én gang per tur, og bare når stemmen er ledig
function tell(key, then) { if (f.told[key]) return false; f.told[key] = true; A.say(key); if (then) { f.told[then] = true; A.sayAfter(then); } return true; }   // viktig: én gang per tur, avbryter småtips
function warn(key, gap) { const now = U.T; if (said[key] && now - said[key] < (gap || 7)) return; said[key] = now; f.told[key] = true; A.say(key); }   // avbryter

function reset(id, x) {
  const P = FLY.PLANE[id];
  f = {
    id, P, x: x || 0, alt: 0, v: 0, th: 0, pitch: 0, gear: true, gearK: 1, ab: false, abK: 0, air: false, airT: 0,
    state: id === 'pass' ? 'board' : 'fly', stT: U.T, steer: null, stars: 0, got: {}, told: {}, force: 0, loopT: 0, spin: 0,
    D: P.vmax * 60, RW: P.vmax * 5, touched: false, boom: false, groundT: 0, legStart: Math.round((x || 0) / (P.vmax * 60)), trail: 0, flash: 0
  };
  if (f.state === 'board') A.say('f_pass_board'); else A.say('f_gas');
}

function layout() {
  const { W, H, safe } = V;
  const m = Math.max(10, Math.min(W, H) * 0.025), b = clamp(Math.min(W, H) * 0.16, 58, 108);
  const S = 0.3 * Math.sqrt(W * H) / 300;
  const baseG = H - safe.bottom - Math.max(64, H * 0.15);
  const hLow = (baseG - H * 0.48) / S;
  const camAlt = Math.max(0, f.alt - hLow);
  const gY = baseG + camAlt * S;
  const px = safe.left + (W - safe.left - safe.right) * (H > W ? 0.5 : 0.32);
  const py = gY - (f.alt + f.P.ground) * S;
  const lw = clamp(Math.min(W, H) * 0.15, 56, 100), lh = clamp(H * 0.46, 150, 380);
  const lever = { x: safe.left + m, y: H - safe.bottom - m - lh, w: lw, h: lh };
  return { m, b, S, gY, px, py, lever, baseG };
}
const airportAt = (x) => Math.round(x / f.D);
function onRunway(x) { const k = airportAt(x), d = x - k * f.D; return d > -f.RW * 0.18 && d < f.RW * 0.95; }

function bounce(key) {
  f.alt = 2; f.air = true; f.force = 0.9; f.v = Math.max(f.v, f.P.vto * 1.15); f.pitch = f.P.pitch * 0.4;
  A.sfx.boing(); warn(key, 5);
  const L = layout(); U.burst('dust', L.px, L.gY, 10, { size: 16, up: 60, g: 80, vx: -f.v * L.S * 0.3 });
}

function update(dt, L) {
  const P = f.P;
  if (f.state === 'board') { if (U.T - f.stT > 6.5) { f.state = 'fly'; f.stT = U.T; A.sayAfter('f_gas'); } return; }
  if (f.state === 'done') { f.v = Math.max(0, f.v - P.vmax * dt); f.th = lerp(f.th, 0, 1 - Math.exp(-4 * dt)); return; }
  // --- fart ---
  f.abK = lerp(f.abK, f.ab ? 1 : 0, 1 - Math.exp(-4 * dt));
  let vt = f.th * (P.vmax + (P.ab ? (P.ab - P.vmax) * f.abK : 0));
  if (f.air) { vt -= Math.sin(f.pitch) * P.vmax * 0.18; if (P.gear && f.gearK > 0.5) vt *= 0.88; }
  f.v += (vt - f.v) * (1 - Math.exp(-P.accel * (f.ab ? 1.6 : 1) * dt));
  if (!f.air && f.th < 0.15) f.v = Math.max(0, f.v - P.vmax * 0.45 * dt);
  f.gearK = clamp(f.gearK + (f.gear ? 1 : -1) * dt * 1.6, 0, 1);
  f.spin += dt * (4 + f.th * 40);
  // --- styring ---
  let want = 0;
  if (f.steer) want = clamp((L.py - f.steer.y) / (Math.min(V.W, V.H) * 0.2), -1, 1) * P.pitch;
  if (f.force > 0) { f.force -= dt; want = P.pitch * 0.6; }
  if (f.loopT > 0) { f.loopT -= dt; want = 0; }
  if (f.air && want < 0) want = Math.max(want, -P.pitch * clamp(f.alt / 450, 0.3, 1));     // flyet retter seg opp selv like over bakken
  if (!f.air) {
    f.groundT += dt;
    if (f.v < P.vto) { if (want > 0.05 && f.th > 0.3 && f.v > P.vto * 0.3 && !f.touched) warn('f_morefart', 9); want = 0; }
    else if (!f.touched) { if (tell('f_pull')) f.pullT = U.T; else if (!f.steer && U.T - (f.pullT || 0) > 8) { f.pullT = U.T; A.sayAfter('f_pull'); } }
    want = Math.max(0, want);
    if (f.touched && f.th > 0.4 && f.groundT > 1.2) warn('f_brake', 6);
    if (f.v >= P.vto && want > 0.05) { f.air = true; f.airT = 0; f.touched = false; A.sfx.whoosh(); tell('f_fly', 'f_steer'); }
  }
  f.pitch += (want - f.pitch) * (1 - Math.exp(-(f.air ? 2.6 : 6) * dt));
  f.x += f.v * Math.cos(f.pitch) * dt;
  if (f.air) {
    f.airT += dt;
    f.alt += f.v * Math.sin(f.pitch) * dt;
    const slow = P.vto * 0.8 - f.v;
    if (slow > 0 && f.force <= 0) { f.alt -= (60 + slow * 1.3) * dt; f.pitch = lerp(f.pitch, -0.12, 1 - Math.exp(-2 * dt)); if (f.alt > 150) warn('f_stall', 8); }
    if (f.alt > P.ceil) { f.alt = P.ceil; f.pitch = Math.min(f.pitch, 0); if (f.steer && want > 0.1) warn('f_top', 14); }
    // --- bakken ---
    if (f.alt <= 0) {
      if (!onRunway(f.x)) bounce('f_noland');
      else if (P.gear && f.gearK < 0.85) { f.gear = true; bounce('f_gear_remind'); }
      else {
        f.alt = 0; f.air = false; f.touched = true; f.groundT = 0; f.ab = false; f.pitch = Math.max(f.pitch, -0.03);
        A.sfx.screech(); U.burst('smoke', L.px - 10 * L.S, L.gY, 8, { size: 10, up: 30, g: -20, vx: -f.v * L.S * 0.4, life: 0.8, col: '#EEE' });
      }
    }
  }
  if (!f.air && f.touched && f.v < 6 && f.th < 0.2) finish();
  // --- stjerner ---
  const leg = Math.floor(f.x / f.D);
  for (const s of starsNear(f.x - 300, f.x + 300)) {
    if (f.got[s.key]) continue;
    if (Math.abs(s.x - f.x) < 150 && Math.abs(s.alt - (f.alt + 30)) < 130) {
      f.got[s.key] = true; f.stars++; A.sfx.star();
      U.burst('star', L.px + (s.x - f.x) * L.S, L.gY - s.alt * L.S, 6, { size: 9, life: 0.6, vx: -f.v * L.S * 0.5 });
    }
  }
  // --- tips underveis ---
  if (f.air && f.loopT <= 0) {
    const T = f.airT;
    if (P.gear && f.gearK > 0.9 && T > 5 && f.x - leg * f.D < f.D * 0.5) tip('f_gear_up');
    if (T > 9) tip('f_stars');
    if (f.id === 'prop' && T > 16) tip('f_prop_tip');
    if (f.id === 'pass' && f.alt > 2700) tip('f_pass_clouds');
    if (f.id === 'jager' && T > 14 && !f.ab) tip('f_jager_ab');
    if (f.id === 'jager' && !f.boom && f.v > 1750) {
      f.boom = true; f.flash = 1; A.sfx.boom(); A.say('f_jager_boom');
      U.addPart({ type: 'ring', x: L.px + 40 * L.S, y: L.py, r0: 60 * L.S, size: 26 * L.S, life: 1.1, vx: -300 });
      U.addPart({ type: 'ring', x: L.px - 10 * L.S, y: L.py, r0: 44 * L.S, size: 18 * L.S, life: 0.9, vx: -420 });
    }
    if (f.v < 1500) f.boom = false;
    const next = (leg + 1) * f.D, dist = next - f.x;
    if (airportAt(f.x) !== f.legStart || dist < f.D * 0.5) {
      if (dist < f.v * 10 + 2500 && dist > 0 && tell('f_airport')) f.ab = false;
      if (P.gear && !f.gear && dist < f.v * 5 + 1500 && dist > -f.RW * 0.5) warn('f_gear_remind', 9);
    }
  }
  if (f.id === 'pass' && !f.air && !f.touched && f.th > 0.5 && f.v > 150) tip('f_pass_heavy');
  // --- røyk og striper ---
  f.trail -= dt;
  if (f.trail <= 0 && f.v > 60) {
    f.trail = 0.035;
    const a = -f.pitch, tx = L.px - 150 * L.S * Math.cos(a), ty = L.py - 150 * L.S * Math.sin(a);
    if (f.id === 'jager' && f.th > 0.3) U.addPart({ type: 'smoke', x: tx - 20 * L.S, y: ty, vx: -f.v * L.S * 0.85, size: 5 * L.S * (1 + f.abK), life: 0.5, alpha: 0.35, col: '#fff' });
    if (f.id === 'pass' && f.alt > 2600) for (const dy of [26, 44]) U.addPart({ type: 'smoke', x: L.px - 20 * L.S, y: L.py + dy * L.S, vx: -f.v * L.S * 0.9, size: 5 * L.S, life: 1.1, alpha: 0.6, col: '#fff' });
    if (!f.air && f.v > 120 && !onRunway(f.x)) U.addPart({ type: 'dust', x: L.px - 30 * L.S, y: L.gY, vx: -f.v * L.S * 0.5, vy: -40, g: 60, size: 14, life: 0.5 });
  }
}

function finish() {
  f.state = 'done'; f.stT = U.T; f.v = 0;
  FLY.S.stars[f.id] = (FLY.S.stars[f.id] || 0) + f.stars; U.save();
  A.sfx.fanfare(); U.confetti(80);
  A.say('f_landed'); if (f.id === 'pass') A.sayAfter('f_pass_arrive');
}
function flyOn() {
  const k = airportAt(f.x), id = f.id;
  reset(id, k * f.D); f.state = 'fly'; A.say('f_gas');
}

// Stjerner henger i buer mellom flyplassene. Samme sted hver gang (regnes ut fra plasseringen).
function starsNear(x0, x1) {
  const out = [], P = f.P, gap = f.D / 9, sp = P.vmax * 0.34;
  for (let g = Math.floor((x0 - sp * 5) / gap); g <= Math.floor(x1 / gap); g++) {
    const leg = Math.floor(g / 9), i = g - leg * 9;
    if (i < 1 || i > 6) continue;
    const base = P.ceil * (0.2 + 0.55 * hash(g * 3.7 + 1)), amp = P.ceil * 0.09 * (hash(g * 9.1) > 0.5 ? 1 : -1);
    for (let j = 0; j < 5; j++) {
      const x = g * gap + j * sp;
      if (x < x0 || x > x1) continue;
      out.push({ key: g + ':' + j, x, alt: base + Math.sin(j / 4 * Math.PI) * amp });
    }
  }
  return out;
}

// ---------- Tegning ----------
function drawSky(L) {
  const P = f.P, a = clamp(f.alt / P.ceil, 0, 1), hi = f.id === 'jager' ? '#14306F' : f.id === 'pass' ? '#2E6FD6' : '#4DA9EE';
  const g = c.createLinearGradient(0, 0, 0, V.H);
  g.addColorStop(0, ART.mix('#6EC1F5', hi, Math.pow(a, 1.1))); g.addColorStop(1, ART.mix('#DFF3FF', '#8CC7F5', a));
  c.fillStyle = g; c.fillRect(0, 0, V.W, V.H);
  ART.sun(c, V.W - V.safe.right - V.W * 0.14, V.safe.top + V.H * 0.2, Math.min(V.W, V.H) * 0.06, U.T);
}
function drawHills(L) {
  const { W } = V, par = 0.25, base = L.gY - (L.gY - L.baseG) * 0.55;    // fjerne fjell flytter seg saktere
  if (base > V.H + 300) return;
  const off = f.x * L.S * par;
  c.fillStyle = '#A9C9E8'; c.beginPath(); c.moveTo(0, base + 400);
  for (let x = 0; x <= W + 20; x += 20) { const u = (x + off) / 260; c.lineTo(x, base - 40 - (Math.sin(u) * 0.5 + Math.sin(u * 2.3 + 1) * 0.3 + Math.sin(u * 0.37) * 0.6 + 1.2) * V.H * 0.07); }
  c.lineTo(W, base + 400); c.closePath(); c.fill();
}
function drawClouds(L, front) {
  const { W, H } = V, P = f.P;
  const bands = f.id === 'prop' ? [[700, 1900, 1100, 1]] : f.id === 'pass' ? [[500, 1600, 1500, 1], [1750, 2450, 330, 1.5]] : [[600, 2000, 1500, 1], [2100, 2900, 420, 1.5], [4200, 6200, 2600, 0.8]];
  bands.forEach(([lo, hi, cw, big], bi) => {
    const w0 = f.x - L.px / L.S - 500;
    for (let i = Math.floor(w0 / cw); i <= Math.floor((w0 + W / L.S + 1000) / cw); i++) {
      const h1 = hash(i * 7.3 + bi * 91), h2 = hash(i * 3.1 + bi * 17 + 5);
      if ((h1 > 0.5) !== front) continue;
      const wx = (i + h2 * 0.7) * cw, alt = lo + hash(i * 1.7 + bi) * (hi - lo);
      const sx = L.px + (wx - f.x) * L.S, sy = L.gY - alt * L.S, s = (170 + h2 * 160) * big * L.S;
      if (sy < -s || sy > H + s) continue;
      ART.cloud(c, sx, sy, s, front ? 0.55 : 0.92);
    }
  });
}
function drawGround(L, t) {
  const { W, H } = V, S = L.S, gY = L.gY;
  if (gY > H + 400 * S) return;
  const xw = (sx) => f.x + (sx - L.px) / S, xs = (wx) => L.px + (wx - f.x) * S;
  const w0 = xw(0) - 400, w1 = xw(W) + 400;
  // bakkefarge: gress, sand ved ferieflyplassen, hav midt mellom flyplassene
  const kind = (wx) => { const k = Math.floor(wx / f.D), u = wx / f.D - k; const odd = ((k % 2) + 2) % 2 === 1; if (u > 0.36 && u < 0.64) return 'sea'; return (odd ? u < 0.36 : u > 0.64) ? 'sand' : 'grass'; };
  const step = 60;
  for (let wx = Math.floor(w0 / step) * step; wx < w1; wx += step) {
    const kd = kind(wx + step / 2);
    c.fillStyle = kd === 'sea' ? '#3E9FDD' : kd === 'sand' ? '#F2DDA0' : '#8CCB5E';
    c.fillRect(xs(wx) - 0.5, gY, step * S + 1, H - gY + 2);
    if (kd === 'sea') { c.fillStyle = 'rgba(255,255,255,.5)'; const wv = (wx / step) % 3 === 0; if (wv) c.fillRect(xs(wx + ((t * 30) % step)), gY + 8 + hash(wx) * 30, 22 * S + 6, 3); }
  }
  c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, gY, W, 5);
  // ting på bakken
  const cell = 240;
  for (let i = Math.floor(w0 / cell); i <= Math.floor(w1 / cell); i++) {
    const wx = (i + hash(i * 5.3) * 0.6) * cell, kd = kind(wx), h = hash(i * 2.9 + 4), sx = xs(wx), s = (110 + hash(i) * 70) * S;
    const k = airportAt(wx), d = wx - k * f.D;
    if (d > -f.RW * 0.45 && d < f.RW * 1.05) continue;            // flyplassen
    if (kd === 'sea') { if (h > 0.8) ART.boat(c, sx, gY + 10, s, t); else if (h < 0.06) { c.fillStyle = '#F2DDA0'; ell(c, sx, gY + 4, s * 1.2, s * 0.2); c.fill(); ART.palm(c, sx, gY, s * 1.2); } }
    else if (kd === 'sand') { if (h > 0.45) ART.palm(c, sx, gY, s * 1.3); else if (h < 0.12) ART.house(c, sx, gY, s * 1.2, '#FFF4DC'); }
    else if (h > 0.62) ART.tree(c, sx, gY, s * 1.2); else if (h > 0.36) ART.pine(c, sx, gY, s * 1.3); else if (h < 0.14) ART.house(c, sx, gY, s * 1.3, h < 0.07 ? '#F4E3C1' : '#E8443A');
  }
  // luftballonger
  for (let i = Math.floor(w0 / 5200); i <= Math.floor(w1 / 5200); i++) {
    const wx = (i + 0.3 + hash(i * 8.8) * 0.5) * 5200, alt = 250 + hash(i * 4.4) * Math.min(1200, f.P.ceil * 0.5);
    if (onRunway(wx)) continue;
    ART.balloon(c, xs(wx), gY - (alt + Math.sin(t + i) * 12) * S, 150 * S, ['#E8443A', '#FF8A2A', '#C16BD8', '#3BB273'][((i % 4) + 4) % 4]);
  }
  // flyplasser
  for (let k = Math.floor(w0 / f.D); k <= Math.ceil(w1 / f.D); k++) {
    const r0 = k * f.D - f.RW * 0.18, r1 = k * f.D + f.RW * 0.95;
    if (r1 < w0 || r0 > w1) continue;
    const odd = ((k % 2) + 2) % 2 === 1, bx = xs(k * f.D);
    ART.hangar(c, bx - 620 * S, gY, 330 * S); ART.tower(c, bx - 330 * S, gY, 300 * S);
    if (f.id === 'pass') ART.terminal(c, bx + 800 * S, gY, 300 * S);
    ART.windsock(c, bx + f.RW * 0.5 * S, gY, 130 * S, t);
    if (odd) { ART.palm(c, bx - 900 * S, gY, 220 * S); ART.palm(c, bx + f.RW * 0.75 * S, gY, 200 * S); }
    const th = Math.max(16, 30 * S);
    c.fillStyle = '#5E6672'; c.fillRect(xs(r0), gY, (r1 - r0) * S, th);
    c.fillStyle = '#fff';
    for (let wx = r0 + 80; wx < r1 - 120; wx += 240) c.fillRect(xs(wx), gY + th * 0.42, 120 * S, th * 0.16);
    for (let j = 0; j < 4; j++) { c.fillRect(xs(r0 + 20 + j * 26), gY + th * 0.15, 14 * S, th * 0.7); c.fillRect(xs(r1 - 34 - j * 26), gY + th * 0.15, 14 * S, th * 0.7); }
    for (let wx = r0; wx <= r1; wx += 300) { c.fillStyle = (Math.floor(t * 2 + wx / 300) % 3 === 0) ? '#FFF7A8' : '#FFB000'; ell(c, xs(wx), gY - 3, 3.5, 3.5); c.fill(); }
  }
}
function drawStars(L, t) {
  for (const s of starsNear(f.x - L.px / L.S - 100, f.x + (V.W - L.px) / L.S + 100)) {
    if (f.got[s.key]) continue;
    const sx = L.px + (s.x - f.x) * L.S, sy = L.gY - s.alt * L.S;
    if (sy < -40 || sy > V.H + 40) continue;
    U.star(sx, sy + Math.sin(t * 3 + s.x) * 4, 34 * L.S * (1 + 0.08 * Math.sin(t * 5 + s.x)), Math.sin(t * 2 + s.x) * 0.2);
  }
}
function drawPlane(L, t) {
  const P = f.P, S = L.S;
  // skygge på bakken
  const sk = clamp(1 - f.alt / 900, 0, 1);
  if (sk > 0) { c.fillStyle = 'rgba(0,0,0,' + 0.18 * sk + ')'; ell(c, L.px, L.gY + 3, 140 * S * (0.5 + 0.5 * sk), 8 * S * (0.5 + 0.5 * sk)); c.fill(); }
  let ang = -f.pitch, ox = 0, oy = 0;
  if (f.loopT > 0) { const k = 1 - f.loopT / 1.7, a = k * TAU, R = 190 * S; ang = -a; ox = Math.sin(a) * R * 0.7; oy = -(1 - Math.cos(a)) * R; }
  c.save(); c.translate(L.px + ox, L.py + oy);
  // roter rundt hjulene når flyet står på bakken, ellers rundt midten
  if (!f.air) { c.translate(-40 * S, P.ground * S); c.rotate(ang); c.translate(40 * S, -P.ground * S); } else c.rotate(ang);
  c.scale(S, S);
  ART.drawPlane(c, f.id, { spin: f.spin, power: f.th, gear: P.gear ? f.gearK : 1, ab: f.abK * (f.th > 0.5 ? 1 : 0), t });
  c.restore();
}
function drawBoarding(L, t) {
  // trapp og passasjerer som går om bord (eller av når vi er framme)
  const S = L.S, k = U.T - f.stT, out = f.state === 'done';
  const dx = L.px + 105 * S, top = L.py - 14 * S + 22 * S, gY = L.gY;
  const slide = f.state === 'fly' ? clamp(k / 1.2, 0, 1) : 0;
  if (slide >= 1) return;
  c.save(); c.translate(slide * 400 * S, 0); c.globalAlpha = 1 - slide;
  c.fillStyle = '#C9D0DA'; c.beginPath(); c.moveTo(dx, top); c.lineTo(dx + 20 * S, top); c.lineTo(dx + 95 * S, gY); c.lineTo(dx + 60 * S, gY); c.closePath(); c.fill();
  c.strokeStyle = '#8A93A1'; c.lineWidth = 3; c.beginPath(); c.moveTo(dx + 8 * S, top - 14 * S); c.lineTo(dx + 82 * S, gY - 14 * S); c.stroke();
  wheelPair(dx + 70 * S, gY, S);
  const cols = ['#E8443A', '#FFD23F', '#3BB273', '#C16BD8', '#FF8A2A', '#2F6FD0'];
  for (let i = 0; i < 6; i++) {
    let u = (k - i * 0.75) / 2.6; if (out) u = 1 - (k - 0.5 - i * 0.75) / 2.6;
    if (u <= 0 && !out) u = 0; if (u >= 1) continue; if (u < 0) u = 0;
    // u: 0 = venter ved terminalen, 0.6 = nederst i trappa, 1 = i døra
    let x, y;
    if (u < 0.6) { x = lerp(dx + (520 + i * 34 * (out ? 0 : 1)) * S, dx + 80 * S, u / 0.6); y = gY; }
    else { const q = (u - 0.6) / 0.4; x = lerp(dx + 80 * S, dx + 10 * S, q); y = lerp(gY, top, q); }
    ART.person(c, x, y, 34 * S, cols[i], u > 0 && u < 1 ? t + i : 0);
  }
  c.restore();
}
function wheelPair(x, y, S) { ART.wheel(c, x - 10 * S, y - 5 * S, 5 * S); ART.wheel(c, x + 14 * S, y - 5 * S, 5 * S); }

function drawHud(L, t) {
  const { W, H, safe } = V, P = f.P, b = L.b, m = L.m;
  // gasshåndtak
  const lv = L.lever, kn = lv.w * 0.5, y0 = lv.y + kn, y1 = lv.y + lv.h - kn, ky = lerp(y1, y0, f.th);
  const needGas = f.state === 'fly' && !f.air && !f.touched && f.th < 0.6;
  if (needGas) { c.fillStyle = 'rgba(255,220,60,' + (0.4 + 0.3 * Math.sin(t * 6)) + ')'; rr(c, lv.x - 6, lv.y - 6, lv.w + 12, lv.h + 12, lv.w * 0.5); c.fill(); }
  c.fillStyle = 'rgba(30,35,60,.55)'; rr(c, lv.x, lv.y, lv.w, lv.h, lv.w * 0.45); c.fill();
  c.fillStyle = '#3BB273'; rr(c, lv.x + lv.w * 0.38, ky, lv.w * 0.24, y1 - ky + kn * 0.3, lv.w * 0.12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, lv.x + lv.w * 0.38, y0 - kn * 0.3, lv.w * 0.24, Math.max(0, ky - y0 + kn * 0.3), lv.w * 0.12); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, lv.x + lv.w / 2, ky + 4, kn * 0.86, kn * 0.86); c.fill();
  c.fillStyle = '#E8443A'; ell(c, lv.x + lv.w / 2, ky, kn * 0.86, kn * 0.86); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, lv.x + lv.w / 2 - kn * 0.25, ky - kn * 0.3, kn * 0.25, kn * 0.16, -0.5); c.fill();
  if (needGas) { const ay = ky - kn * 1.5 - Math.abs(Math.sin(t * 4)) * 16; c.fillStyle = '#FFD23F'; c.strokeStyle = '#E79A00'; c.lineWidth = 3; ART.poly(c, [lv.x + lv.w / 2, ay - kn * 0.6, lv.x + lv.w / 2 + kn * 0.6, ay, lv.x + lv.w / 2 - kn * 0.6, ay]); c.fill(); c.stroke(); }
  if (f.state === 'fly') {
    const set = (y) => { f.th = clamp((y1 - y) / (y1 - y0), 0, 1); if (f.th < 0.85) f.ab = false; };
    U.hitRect(lv.x - m, lv.y - m * 2, lv.w + m * 3, lv.h + m * 4, { down: (x, y) => set(y), move: (x, y) => set(y), up() {} });
  }
  // fartsmåler: rødt = for sakte til å fly, grønt = fort nok
  const gr = b * 0.62, gx = safe.left + m * 2 + b + gr, gy = safe.top + m + gr;
  const top = P.ab || P.vmax, a0 = Math.PI * 0.85, a1 = Math.PI * 2.15, ang = (v) => lerp(a0, a1, clamp(v / (top * 1.05), 0, 1));
  c.fillStyle = 'rgba(255,255,255,.92)'; ell(c, gx, gy, gr, gr); c.fill();
  c.lineWidth = gr * 0.2; c.lineCap = 'butt';
  c.strokeStyle = '#E8443A'; c.beginPath(); c.arc(gx, gy, gr * 0.78, ang(0), ang(P.vto)); c.stroke();
  c.strokeStyle = '#3BB273'; c.beginPath(); c.arc(gx, gy, gr * 0.78, ang(P.vto), ang(P.vmax)); c.stroke();
  if (P.ab) { c.strokeStyle = '#FF8A2A'; c.beginPath(); c.arc(gx, gy, gr * 0.78, ang(P.vmax), ang(top * 1.05)); c.stroke(); }
  const na = ang(f.v);
  c.strokeStyle = '#2B2140'; c.lineWidth = gr * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(na) * gr * 0.72, gy + Math.sin(na) * gr * 0.72); c.stroke();
  c.fillStyle = '#2B2140'; ell(c, gx, gy, gr * 0.12, gr * 0.12); c.fill();
  text(String(Math.round(f.v * P.kmt / P.vmax / 10) * 10), gx, gy + gr * 0.52, gr * 0.36, '#2B2140');
  // hvor langt er det igjen? flyplass – fly – flyplass
  const leg = Math.floor(f.x / f.D + 0.02), u = clamp(f.x / f.D - leg, 0, 1), bw = clamp(W * 0.3, 110, 380), bx = W / 2 - bw / 2 + b * 0.3, byy = safe.top + m + b * 0.3;
  if (W > 520) {
    const q = b * 0.2;
    c.fillStyle = 'rgba(255,255,255,.8)'; rr(c, bx - q * 1.6, byy - q * 1.25, bw + q * 3.2, q * 2.5, q * 1.25); c.fill();
    c.fillStyle = '#C9D0DA'; rr(c, bx, byy - q * 0.25, bw, q * 0.5, q * 0.25); c.fill(); c.fillStyle = '#3BB273'; rr(c, bx, byy - q * 0.25, bw * u, q * 0.5, q * 0.25); c.fill();
    ART.tower(c, bx - q * 0.4, byy + q * 0.85, q * 1.5); ART.tower(c, bx + bw + q * 0.4, byy + q * 0.85, q * 1.5);
    c.save(); c.translate(bx + bw * u, byy - q * 0.1); c.scale(q / 110, q / 110); ART.drawPlane(c, f.id, { gear: 0, power: 0 }); c.restore();
  }
  // stjerner
  const sx = W - safe.right - m - b * 0.9, sy = safe.top + m + b * 0.32;
  c.fillStyle = 'rgba(255,255,255,.8)'; rr(c, sx - b * 0.55, sy - b * 0.3, b * 1.45, b * 0.6, b * 0.3); c.fill();
  U.star(sx - b * 0.22, sy, b * 0.2); text(String(f.stars), sx + b * 0.1, sy + 2, b * 0.36, '#2B2140', { align: 'left' });
  // hjem
  button(safe.left + m, safe.top + m, b * 0.8, b * 0.8, { id: 'fhome', draw: (x, y, s) => ART.ICON.home(c, x, y, s), tap() { A.sfx.tap(); U.go('plane', f.id); } });
  if (f.state !== 'fly') return;
  // knapper nede til høyre
  let x = W - safe.right - m - b; const y = H - safe.bottom - m - b;
  if (P.gear) {
    const remind = f.air && ((!f.gear && f.told.f_airport && !onRunway(f.x) || (!f.gear && onRunway(f.x) && airportAt(f.x) !== f.legStart)) || (f.gear && f.told.f_gear_up && !f.told.f_gear_in));
    button(x, y, b, b, { id: 'gear', pulse: remind, bg: f.gear ? '#FFFAF0' : '#DDF3E4', draw: (cx, cy, s) => ART.ICON.wheel(c, cx - s * 0.08, cy, s, !f.gear), tap() {
      if (!f.air) { A.sfx.nope(); return; }
      f.gear = !f.gear; A.sfx.gear();
      if (!f.gear) { if (!f.told.f_gear_in) { f.told.f_gear_in = true; A.say('f_gear_in'); } } else A.say('f_gear_out');
    } });
    x -= b + m;
  }
  if (P.ab) {
    button(x, y, b, b, { id: 'ab', pulse: f.air && !f.ab && f.told.f_jager_ab && !f.told.abUsed, bg: f.ab ? '#FFD9A8' : '#FFFAF0', active: f.ab, ring: f.ab ? '#FF8A2A' : null, draw: (cx, cy, s) => ART.ICON.flame(c, cx, cy, s, t), tap() {
      if (!f.air) { A.sfx.nope(); return; }
      f.ab = !f.ab; f.told.abUsed = true; if (f.ab) { f.th = 1; A.sfx.whoosh(); } else A.sfx.tap();
    } });
    x -= b + m;
  }
  if (f.id !== 'pass') {
    button(x, y, b, b, { id: 'loop', dim: !f.air, draw: (cx, cy, s) => ART.ICON.loop(c, cx, cy, s), tap() {
      if (!f.air || f.loopT > 0 || f.v < P.vto) { A.sfx.nope(); return; }
      f.loopT = 1.7; A.sfx.whoosh(); if (!f.told.f_loop) { f.told.f_loop = true; A.say('f_loop'); }
    } });
  }
  // en liten hånd som viser hvor man kan holde fingeren for å lette
  if (!f.air && !f.touched && f.v >= P.vto && !f.steer) {
    const hy = L.py - Math.min(V.W, V.H) * 0.22 + Math.sin(t * 4) * 8, hx = L.px + 60 * L.S;
    c.fillStyle = 'rgba(255,220,60,.4)'; ell(c, hx, hy, 34 + Math.sin(t * 6) * 6, 34 + Math.sin(t * 6) * 6); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = '#2B2140'; c.lineWidth = 3; rr(c, hx - 9, hy - 6, 18, 40, 9); c.fill(); c.stroke(); ell(c, hx, hy + 30, 20, 16); c.fill(); c.stroke(); c.fillStyle = '#fff'; rr(c, hx - 7.5, hy + 4, 15, 26, 7); c.fill();
  }
}
function drawDone(L, t) {
  const { W, H } = V, k = clamp((U.T - f.stT - 0.6) / 0.4, 0, 1);
  if (k <= 0) return;
  const pw = Math.min(W * 0.8, 460), ph = Math.min(H * 0.5, 250), x = (W - pw) / 2, y = V.safe.top + (H * 0.42 - ph / 2) + (1 - U.ease(k)) * -H * 0.5;
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, x, y + 8, pw, ph, 30); c.fill();
  c.fillStyle = '#FFFAF0'; rr(c, x, y, pw, ph, 30); c.fill();
  const s = ph * 0.2;
  U.star(x + pw / 2 - s * 1.1, y + ph * 0.28, s, Math.sin(t * 2) * 0.15); text(String(f.stars), x + pw / 2 + s * 0.3, y + ph * 0.29, s * 1.7, '#2B2140', { align: 'left' });
  const bw = pw * 0.36, bh = ph * 0.36, by = y + ph * 0.54;
  button(x + pw * 0.09, by, bw, bh, { id: 'dhome', draw: (cx, cy, z) => ART.ICON.home(c, cx, cy, z * 1.1), tap() { A.sfx.tap(); U.go('home'); } });
  button(x + pw * 0.55, by, bw, bh, { id: 'dagain', bg: '#3BB273', pulse: true, draw: (cx, cy, z) => ART.ICON.play(c, cx, cy, z * 1.1), tap() { A.sfx.pop(); flyOn(); } });
}

U.scenes.flight = {
  enter(id) { reset(id, 0); },
  leave() { A.engineStop(); A.stopVoice(); },
  draw(t, dt) {
    let L = layout();
    update(dt, L);
    L = layout();
    if (f.state === 'fly' || f.th > 0.02) A.engine(f.id === 'prop' ? 'prop' : 'jet', clamp(f.th * 0.8 + f.v / (f.P.ab || f.P.vmax) * 0.2, 0, 1), f.abK > 0.5); else A.engineStop();
    drawSky(L); drawHills(L); drawClouds(L, false); drawGround(L, t); drawStars(L, t);
    // fartsstriper
    if (f.v > f.P.vto) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; const n = Math.round(f.v / 220); for (let i = 0; i < n; i++) { const y = hash(i * 3.3 + Math.floor(t * 3 + i)) * V.H, x = V.W - ((t * f.v * L.S * 1.6 + hash(i) * V.W * 2) % (V.W * 1.4)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + f.v * L.S * 0.08, y); c.stroke(); } }
    U.drawParts((p) => p.type === 'smoke' || p.type === 'dust');
    if (f.id === 'pass' && (f.state === 'board' || f.state === 'done' || U.T - f.stT < 1.3) && !f.air && f.v < 5) drawBoarding(L, t);
    drawPlane(L, t);
    drawClouds(L, true);
    U.drawParts((p) => p.type !== 'smoke' && p.type !== 'dust');
    if (f.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + f.flash * 0.6 + ')'; c.fillRect(0, 0, V.W, V.H); f.flash -= dt * 3; }
    drawHud(L, t);
    if (f.state === 'done') drawDone(L, t);
  },
  down(x, y, id) { if (f.state === 'board') { f.stT = Math.min(f.stT, U.T - 6.5); return; } if (f.state === 'fly') f.steer = { id, y }; },
  move(x, y, id) { if (f.steer && f.steer.id === id) f.steer.y = y; },
  up(x, y, moved, cancel, id) { if (f.steer && f.steer.id === id) f.steer = null; }
};
FLY.flight = { layout, onRunway, starsNear, get f() { return f; } };
})();
