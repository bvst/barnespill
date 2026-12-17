'use strict';
/* Flyskolen – «Hvordan virker det?»: levende tegninger om vingen, propellen, jetmotoren og rorene, steg for steg. */
(function () {
const U = FLY.ui, A = FLY.audio, ART = FLY.art;
const { c, V, text, button, clamp, lerp } = U;
const { ell, rr, poly, hash, TAU } = ART;

let cur = null;
const BYID = {}; for (const e of FLY.EXPLAINS) BYID[e.id] = e;
function open(id) {
  cur = { id, step: 1, steps: BYID[id].steps, t0: U.T, k: 0, lift: 0, alt: 0, flew: false, th: 0, w: 1.2, wow: false, bal: 0, dx: 0, dy: 0, held: false, lastTouch: -9, px: 0, py: 0 };
  A.say(id + '_1');
}
function step(d) {
  const n = clamp(cur.step + d, 1, cur.steps);
  if (n === cur.step) { A.say(cur.id + '_' + n); return; }
  cur.step = n; cur.t0 = U.T; A.sfx.tap(); A.say(cur.id + '_' + n);
}

// Tegneflaten er 1000 x 560 «punkter», skalert inn på skjermen.
let box = { ox: 0, oy: 0, s: 1 };
const bx = (x) => (x - box.ox) / box.s, by = (y) => (y - box.oy) / box.s;
function vhit(x, y, w, h, opt) { U.hitRect(box.ox + x * box.s, box.oy + y * box.s, w * box.s, h * box.s, opt); }
function glow(x, y, w, h, t) {
  c.save(); c.strokeStyle = 'rgba(255,196,0,' + (0.6 + Math.sin(t * 5) * 0.35) + ')'; c.lineWidth = 9; c.setLineDash([22, 12]); c.lineDashOffset = -t * 40;
  rr(c, x, y, w, h, 24); c.stroke(); c.restore();
}
function arrow(x0, y0, x1, y1, col, w) {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0); if (len < 4) return;
  const hd = Math.min(w * 1.6, len * 0.6);
  c.save(); c.translate(x0, y0); c.rotate(a);
  c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round';
  poly(c, [0, -w / 2, len - hd, -w / 2, len - hd, -w, len, 0, len - hd, w, len - hd, w / 2, 0, w / 2]); c.stroke(); c.fill();
  c.restore();
}
function label(str, x, y, col) { text(str, x, y, 30, col, { stroke: '#fff' }); }
function clouds(t, speed, vertical) {
  for (let i = 0; i < 6; i++) {
    const s = 60 + hash(i) * 50;
    if (vertical) ART.cloud(c, 80 + hash(i + 2) * 840, ((hash(i + 5) * 760 + t * speed) % 760) - 100, s, 0.8);
    else ART.cloud(c, 1100 - ((hash(i + 5) * 1300 + t * speed) % 1300), 40 + hash(i + 2) * 420, s, 0.8);
  }
}
function lever(x, y, w, h, k, set, pulse, t) {
  const kn = w * 0.5, y0 = y + kn, y1 = y + h - kn, ky = lerp(y1, y0, k);
  if (pulse) { c.fillStyle = 'rgba(255,220,60,' + (0.4 + 0.3 * Math.sin(t * 6)) + ')'; rr(c, x - 8, y - 8, w + 16, h + 16, w * 0.5); c.fill(); }
  c.fillStyle = 'rgba(30,35,60,.55)'; rr(c, x, y, w, h, w * 0.45); c.fill();
  c.fillStyle = '#3BB273'; rr(c, x + w * 0.38, ky, w * 0.24, y1 - ky + kn * 0.3, w * 0.12); c.fill();
  c.fillStyle = '#E8443A'; ell(c, x + w / 2, ky, kn * 0.86, kn * 0.86); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
  const f = (px, py) => set(clamp((y1 - by(py)) / (y1 - y0), 0, 1));
  vhit(x - 30, y - 30, w + 60, h + 60, { down: f, move: f, up() {} });
}

// ---------- 1. Vingen og løft ----------
function wingPath() { c.beginPath(); c.moveTo(320, 300); c.quadraticCurveTo(520, 205, 650, 248); c.quadraticCurveTo(702, 268, 690, 292); c.quadraticCurveTo(680, 314, 620, 313); c.quadraticCurveTo(450, 314, 320, 300); c.closePath(); }
function streamY(x, y0) {
  const d = y0 - 285, near = Math.exp(-(d / 120) * (d / 120)), wide = Math.exp(-(d / 230) * (d / 230));
  let y = y0;
  if (x > 300 && x < 710) { const q = Math.sin(Math.PI * (x - 300) / 410); y += (d < 0 ? -62 : 16) * q * q * near; }
  if (x < 660) y += wide * 105 * Math.pow((660 - x) / 660, 1.4);      // bak vingen er lufta bøyd nedover
  return y;
}
function drawVinge(t, dt) {
  const st = cur.step, flow = st === 1 ? 0 : st === 4 ? cur.k : 0.7;
  cur.th += flow * dt * 260;
  if (st >= 2) {
    c.lineWidth = 6; c.lineCap = 'round';
    [150, 205, 255, 325, 370, 420].forEach((y0, i) => {
      c.strokeStyle = 'rgba(74,163,232,' + (0.35 + 0.5 * Math.min(1, flow * 1.4)) + ')'; c.setLineDash([34, 26]); c.lineDashOffset = -cur.th - i * 17;
      c.beginPath(); for (let x = 1000; x >= -20; x -= 10) c.lineTo(x, streamY(x, y0)); c.stroke();
    });
    c.setLineDash([]);
  }
  c.save(); c.translate(500, 290); c.rotate(-0.09); c.translate(-500, -290);
  wingPath(); c.fillStyle = '#E8443A'; c.fill(); c.strokeStyle = 'rgba(30,35,60,.4)'; c.lineWidth = 4; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(420, 268); c.quadraticCurveTo(540, 232, 640, 256); c.stroke();
  c.restore();
  // lite fly som viser hvor vingen sitter
  c.save(); c.translate(150, 78); c.scale(0.62, 0.62); ART.drawPlane(c, 'prop', { spin: t * 12, power: flow, gear: 1 }); c.restore();
  if (st === 1) {
    glow(96, 76, 100, 36, t);
    c.strokeStyle = 'rgba(255,196,0,.9)'; c.lineWidth = 5; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(170, 116); c.lineTo(400, 240); c.stroke(); c.setLineDash([]);
    label('rund', 716, 236, '#2B2140'); label('spiss', 300, 268, '#2B2140');
  }
  if (st >= 3) {
    const lift = st === 4 ? cur.k * cur.k : 0.6;
    arrow(250, 385, 205, 505, '#4AA3E8', 26); label('luft', 300, 480, '#2F6FD0');
    arrow(500, 232, 500, 232 - 30 - 190 * lift, '#3BB273', 34); if (lift > 0.15) label('løft', 580, 150, '#2A8F58');
    if (st === 4) { arrow(500, 322, 500, 322 + 120, '#8A6FC8', 34); label('tyngde', 610, 420, '#6B4FB0'); }
  }
  if (st === 4) {
    lever(40, 170, 84, 330, cur.k, (k) => { cur.k = k; cur.lastTouch = U.T; }, cur.lastTouch < 0, t);
    // et lite fly til høyre som letter når løftet er sterkere enn tyngden
    const want = clamp((220 * cur.k * cur.k - 120) / 100, 0, 1);
    cur.alt = lerp(cur.alt, want, 1 - Math.exp(-2 * dt));
    c.fillStyle = '#8CCB5E'; rr(c, 790, 500, 190, 26, 10); c.fill(); c.fillStyle = '#5E6672'; c.fillRect(800, 500, 170, 8);
    c.save(); c.translate(885, 470 - cur.alt * 300); c.rotate(-0.25 * clamp(want - cur.alt, -1, 1) - (cur.alt > 0.02 ? 0.05 : 0)); c.scale(0.5, 0.5); ART.drawPlane(c, 'prop', { spin: t * 3 + cur.th * 0.2, power: cur.k, gear: 1 }); c.restore();
    if (cur.alt > 0.5 && !cur.flew) { cur.flew = true; A.sfx.sparkle(); U.burst('star', box.ox + 885 * box.s, box.oy + 300 * box.s, 16, { size: 12 }); }
    if (cur.alt < 0.05) cur.flew = false;
  }
  A.engine('prop', st === 4 ? cur.k : 0.2);
}

// ---------- 2. Propellen ----------
function propFront(x, y, r, th, w) {
  c.fillStyle = '#fff'; ell(c, x, y, r * 1.12, r * 1.12); c.fill(); c.strokeStyle = '#C9D0DA'; c.lineWidth = 5; c.stroke();
  c.fillStyle = '#E9EDF2'; ell(c, x, y, r * 0.42, r * 0.42); c.fill();
  if (w > 7) { c.fillStyle = 'rgba(70,75,90,' + clamp((w - 7) / 20, 0, 0.3) + ')'; ell(c, x, y, r, r); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(th); c.globalAlpha = w > 9 ? 0.45 : 1;
  for (let i = 0; i < 3; i++) {
    c.rotate(TAU / 3);
    c.fillStyle = '#3B424F'; c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-r * 0.2, -r * 0.6, 0, -r); c.lineTo(0, 0); c.closePath(); c.fill();
    c.fillStyle = '#7C8594'; c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(r * 0.14, -r * 0.6, 0, -r); c.lineTo(0, 0); c.closePath(); c.fill();
    c.fillStyle = '#FFD23F'; ell(c, 0, -r * 0.95, r * 0.05, r * 0.05); c.fill();
  }
  c.restore();
  c.fillStyle = '#444B57'; ell(c, x, y, r * 0.16, r * 0.16); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, x - r * 0.05, y - r * 0.05, r * 0.05, r * 0.05); c.fill();
}
function drawPropell(t, dt) {
  const st = cur.step;
  if (st === 1) cur.w = lerp(cur.w, 1.2, 1 - Math.exp(-3 * dt)); else if (st < 4) cur.w = lerp(cur.w, 11, 1 - Math.exp(-1.5 * dt)); else cur.w = Math.max(0, cur.w - cur.w * 0.45 * dt - 0.3 * dt);
  cur.th += cur.w * dt * 1.6;
  const go = st >= 3 ? cur.w / 16 : 0;
  cur.px += go * dt * 700;
  clouds(cur.px / 40, 40, false);
  c.fillStyle = '#8CCB5E'; c.fillRect(0, 500, 1000, 60); c.fillStyle = '#5E6672'; c.fillRect(0, 500, 1000, 14);
  c.fillStyle = '#fff'; for (let x = -((cur.px) % 120); x < 1000; x += 120) c.fillRect(x, 505, 60, 4);
  if (st >= 3) {       // lufta som blir skjøvet bakover
    c.strokeStyle = 'rgba(74,163,232,.75)'; c.lineWidth = 6; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const y = 178 + i * 30, x = 700 - ((cur.px * 1.6 + hash(i) * 800) % 800); if (x > 20) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 30 - go * 90, y); c.stroke(); } }
  }
  const bob = st >= 3 ? Math.sin(t * 3) * 4 : 0;
  c.save(); c.translate(400, 300 + bob); c.scale(2, 2); ART.drawPlane(c, 'prop', { spin: cur.th, power: clamp(cur.w / 9, 0, 1), gear: 1 }); c.restore();
  if (st === 2) {     // motoren inni nesa
    c.save(); c.translate(0, bob);
    c.fillStyle = '#39424F'; rr(c, 616, 262, 76, 84, 12); c.fill();
    for (let i = 0; i < 2; i++) { const py = Math.sin(cur.th + i * Math.PI) * 12; c.fillStyle = '#C9D0DA'; rr(c, 626 + i * 32, 280 + py, 24, 26, 5); c.fill(); c.strokeStyle = '#8A93A1'; c.lineWidth = 5; c.beginPath(); c.moveTo(638 + i * 32, 306 + py); c.lineTo(638 + i * 32, 332); c.stroke(); }
    c.strokeStyle = '#FFD23F'; c.lineWidth = 8; c.beginPath(); c.moveTo(622, 334); c.lineTo(700, 334); c.lineTo(712, 304); c.stroke();
    c.restore();
    glow(600, 246, 108, 116, t); label('motor', 654, 222, '#2B2140');
  }
  propFront(868, 150, 104, cur.th, cur.w);
  if (st === 1) glow(748, 30, 240, 240, t);
  if (st >= 3) { arrow(300, 440, 110, 440, '#4AA3E8', 26); label('luft', 210, 402, '#2F6FD0'); arrow(330, 120, 330 + 60 + go * 260, 120, '#3BB273', 30); label('framover', 400, 76, '#2A8F58'); }
  if (st === 4) {
    const tap = () => { A.init(); cur.w = Math.min(17, cur.w + 2.6); A.sfx.click(); cur.lastTouch = U.T; };
    vhit(650, 150, 130, 310, { down: tap, up() {} }); vhit(748, 30, 240, 240, { down: tap, up() {} });
    if (U.T - cur.lastTouch > 2) { glow(672, 160, 90, 290, t); }
    const n = Math.floor(clamp(cur.w / 15, 0, 1) * 5 + 0.01);
    for (let i = 0; i < 5; i++) { c.globalAlpha = i < n ? 1 : 0.25; U.star(390 + i * 56, 532, 22); } c.globalAlpha = 1;
    if (n >= 5 && !cur.wow) { cur.wow = true; A.sfx.fanfare(); U.confetti(50); }
    if (n < 3) cur.wow = false;
  }
  A.engine('prop', clamp(cur.w / 15, 0, 1));
}

// ---------- 3. Jetmotoren ----------
function jetH(x) {       // halv høyde på luftkanalen inni motoren
  if (x > 870) return 110 + (x - 870) * 0.5;
  if (x > 780) return 110;
  if (x > 560) return lerp(46, 110, (x - 560) / 220);
  if (x > 480) return lerp(72, 46, (x - 480) / 80);
  if (x > 400) return 72;
  if (x > 330) return lerp(58, 72, (x - 330) / 70);
  if (x > 150) return lerp(42, 58, (x - 150) / 180);
  return 42 + (150 - x) * 0.12;
}
function drawJet(t, dt) {
  const st = cur.step, Y = 300;
  clouds(t, 30, false);
  const outer = (x) => (x > 330 ? 138 : lerp(70, 138, (x - 150) / 180));
  // skallet
  c.beginPath(); c.moveTo(150, Y - outer(150));
  for (let x = 150; x <= 860; x += 10) c.lineTo(x, Y - outer(x));
  c.quadraticCurveTo(892, Y - 136, 880, Y - 110); c.lineTo(880, Y + 110); c.quadraticCurveTo(892, Y + 136, 860, Y + 138);
  for (let x = 860; x >= 150; x -= 10) c.lineTo(x, Y + outer(x));
  c.closePath(); c.fillStyle = '#E9EDF2'; c.fill(); c.strokeStyle = 'rgba(30,35,60,.4)'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#2F6FD0'; c.fillRect(800, Y - 138, 26, 28); c.fillRect(800, Y + 110, 26, 28);
  // luftkanalen (motoren er skåret opp så vi ser inn)
  const g = c.createLinearGradient(880, 0, 150, 0);
  g.addColorStop(0, '#DCEFFB'); g.addColorStop(0.42, '#BFDCF5'); g.addColorStop(0.5, '#FFE7B0'); g.addColorStop(0.75, '#FFC58A'); g.addColorStop(1, '#FFB08A');
  c.beginPath(); for (let x = 880; x >= 150; x -= 10) c.lineTo(x, Y - jetH(x)); for (let x = 150; x <= 880; x += 10) c.lineTo(x, Y + jetH(x)); c.closePath(); c.fillStyle = g; c.fill();
  // flammer i brennkammeret og ut bak
  for (const dy of [-40, 40]) { ART.flame(c, 548, Y + dy, 120, 20, t + dy, false); }
  ART.flame(c, 160, Y, 150, 36, t, true);
  // luftbobler: blå og rolige inn, klemt sammen, så varme og raske ut
  for (let i = 0; i < 80; i++) {
    const u = (hash(i) + t * 0.22) % 1, gx = 0.62 * u + 0.38 * u * u * u, x = 1000 - 1000 * gx;
    let lane = hash(i + 50) * 2 - 1; lane = (lane < 0 ? -1 : 1) * (0.24 + 0.72 * Math.abs(lane));
    const y = Y + lane * (jetH(x) - 9);
    c.fillStyle = x > 560 ? '#4AA3E8' : x > 400 ? '#FF8A2A' : '#F25A2A';
    ell(c, x, y, x > 560 ? 6 : 5, x > 560 ? 6 : 5); c.fill();
    if (x < 400) { c.globalAlpha = 0.4; ell(c, x + 14, y, 5, 4); c.fill(); c.globalAlpha = 1; }
  }
  // akselen og bladene
  c.fillStyle = '#8A93A1'; rr(c, 340, Y - 9, 500, 18, 9); c.fill();
  c.beginPath(); c.moveTo(835, Y - 26); c.quadraticCurveTo(880, Y, 835, Y + 26); c.closePath(); c.fillStyle = '#5E6B7D'; c.fill();
  const blades = (x, n, col, sp, wdt) => { const h = jetH(x) - 4; c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = t * sp + i * TAU / n, yy = Math.sin(a) * h, k = Math.cos(a); if (k < 0) continue; c.lineWidth = wdt * (0.3 + 0.7 * k); c.beginPath(); c.moveTo(x, Y + Math.sign(yy) * 10); c.lineTo(x, Y + yy); c.stroke(); } };
  blades(815, 14, '#5E6B7D', 5, 13);
  for (const x of [745, 690, 640, 596]) blades(x, 12, '#7C8594', 7, 8);
  blades(366, 12, '#B0663C', 7, 10);
  // dyser som spruter inn drivstoff
  for (const dy of [-40, 40]) { c.fillStyle = '#5E6B7D'; rr(c, 546, Y + dy - 7, 22, 14, 5); c.fill(); for (let i = 0; i < 3; i++) { const u = (t * 2 + i / 3) % 1; c.fillStyle = 'rgba(255,210,63,' + (1 - u) + ')'; ell(c, 546 - u * 40, Y + dy + (i - 1) * u * 12, 4, 4); c.fill(); } }
  if (st === 1) { glow(770, 172, 124, 256, t); label('vifte', 832, 140, '#2B2140'); arrow(990, 110, 900, 200, '#4AA3E8', 22); }
  if (st === 2) { glow(566, 200, 204, 200, t); label('klemmes sammen', 668, 172, '#2B2140'); }
  if (st === 3) { glow(396, 212, 176, 176, t); label('brenner', 484, 184, '#C2410C'); }
  if (st === 4) {
    glow(140, 226, 200, 148, t);
    arrow(330, 480, 130, 480, '#F25A2A', 26); label('varm luft', 230, 520, '#C2410C');
    arrow(430, 480, 660, 480, '#3BB273', 30); label('framover', 545, 520, '#2A8F58');
    // ballongen: lufta ut den ene veien, ballongen fyker den andre veien
    const bk = cur.bal > 0 ? (U.T - cur.bal) / 1.6 : 0;
    if (bk >= 1.7) cur.bal = 0;
    if (bk < 1) {
      const xx = 420 + bk * bk * 560, yy = 82 + Math.sin(bk * 18) * 10 * bk, sz = 1 - bk * 0.55;
      if (bk > 0) for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.8 - i * 0.15) + ')'; ell(c, xx - 60 * sz - i * 26, yy + Math.sin(t * 20 + i) * 5, 9 + i * 2, 9 + i * 2); c.fill(); }
      c.fillStyle = '#E8443A'; ell(c, xx, yy, 52 * sz, 40 * sz); c.fill(); poly(c, [xx - 50 * sz, yy, xx - 68 * sz, yy - 9 * sz, xx - 68 * sz, yy + 9 * sz]); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, xx + 14 * sz, yy - 14 * sz, 14 * sz, 8 * sz, -0.4); c.fill();
      if (bk === 0) { glow(350, 30, 150, 104, t); vhit(330, 10, 190, 150, { tap() { cur.bal = U.T; A.sfx.puff(); A.sfx.whoosh(); } }); }
    }
  }
  A.engine('jet', 0.45);
}

// ---------- 4. Rorene ----------
function flap(x, y, w, h) { c.fillStyle = '#FFD23F'; c.strokeStyle = '#E79A00'; c.lineWidth = 3; rr(c, x, y, w, h, 4); c.fill(); c.stroke(); }
function drawRor(t, dt) {
  const st = cur.step;
  const idle = !cur.held && U.T - cur.lastTouch > 2.5;
  if (!cur.held) { cur.dx = lerp(cur.dx, idle && st >= 3 ? Math.sin(t * 1.4) * 0.8 : 0, 1 - Math.exp(-6 * dt)); cur.dy = lerp(cur.dy, idle && st < 3 ? Math.sin(t * 1.4) * 0.8 : 0, 1 - Math.exp(-6 * dt)); }
  const dx = cur.dx, dy = cur.dy;
  clouds(t, st === 4 ? 90 : 70, st === 4);
  if (st <= 2) {
    cur.py = clamp(cur.py - dy * 90 * dt, -70, 70); if (!cur.held && !idle) cur.py = lerp(cur.py, 0, 1 - Math.exp(-2 * dt));
    c.save(); c.translate(400, 285 + cur.py); c.rotate(-dy * 0.3); c.scale(1.9, 1.9);
    ART.drawPlane(c, 'prop', { spin: t * 20, power: 0.8, gear: 1 });
    c.translate(-126, -8); c.rotate(dy * 0.55); flap(-34, -5, 36, 10);
    c.restore();
    if (st === 2) { glow(110, 220 + cur.py, 120, 100, t); label('høyderor', 170, 190 + cur.py, '#2B2140'); }
  } else if (st === 3) {
    cur.px = clamp(cur.px + dx * 80 * dt, -110, 110); if (!cur.held && !idle) cur.px = lerp(cur.px, 0, 1 - Math.exp(-2 * dt));
    c.save(); c.translate(400 + cur.px, 290); c.rotate(dx * 0.42);
    c.fillStyle = 'rgba(70,75,90,.14)'; ell(c, 0, 0, 120, 120); c.fill();
    c.fillStyle = ART.shade('#E8443A', -0.28); rr(c, -100, -58, 200, 13, 6); c.fill(); rr(c, -7, -140, 14, 100, 6); c.fill();
    ART.strut(c, -50, 30, -66, 78, 7); ART.strut(c, 50, 30, 66, 78, 7); c.fillStyle = '#2B2B33'; rr(c, -76, 66, 20, 34, 9); c.fill(); rr(c, 56, 66, 20, 34, 9); c.fill();
    c.fillStyle = ART.shade('#E8443A', -0.14); rr(c, -300, 6, 600, 24, 12); c.fill();
    flap(-296, 14 + dx * 16, 96, 14); flap(200, 14 - dx * 16, 96, 14);
    c.fillStyle = '#E8443A'; ell(c, 0, 0, 56, 56); c.fill(); c.strokeStyle = 'rgba(30,35,60,.35)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(160,215,255,.9)'; c.beginPath(); c.arc(0, -8, 44, Math.PI * 1.08, Math.PI * 1.92); c.closePath(); c.fill();
    c.restore();
    label('balanseror', 400 + cur.px, 404, '#2B2140');
  } else {
    c.save(); c.translate(400, 285); c.rotate(dx * 0.4);
    c.fillStyle = 'rgba(70,75,90,.2)'; ell(c, 0, -212, 96, 9); c.fill();
    c.fillStyle = ART.shade('#E8443A', -0.14); rr(c, -260, -60, 520, 70, 26); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-250, -2, 500, 6);
    c.fillStyle = ART.shade('#E8443A', -0.28); rr(c, -92, 150, 184, 38, 14); c.fill();
    c.fillStyle = '#E8443A'; ell(c, 0, 0, 44, 200); c.fill(); c.strokeStyle = 'rgba(30,35,60,.35)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#E9EDF2'; c.beginPath(); c.ellipse(0, 0, 44, 200, 0, Math.PI * 1.22, Math.PI * 1.78); c.closePath(); c.fill();
    c.fillStyle = 'rgba(160,215,255,.9)'; ell(c, 0, -60, 26, 50); c.fill();
    c.translate(0, 168); c.rotate(-dx * 0.6); flap(-6, 0, 12, 56);
    c.restore();
    glow(340, 420, 120, 100, t); label('sideror', 250, 500, '#2B2140');
  }
  // spaken
  const jx = 850, jy = 400, R = 76;
  if (cur.lastTouch < 0) { c.fillStyle = 'rgba(255,220,60,' + (0.4 + 0.3 * Math.sin(t * 6)) + ')'; ell(c, jx, jy, R + 34, R + 34); c.fill(); }
  c.fillStyle = 'rgba(30,35,60,.5)'; ell(c, jx, jy, R + 18, R + 18); c.fill();
  c.fillStyle = 'rgba(255,255,255,.2)'; ell(c, jx, jy, R - 8, R - 8); c.fill();
  c.strokeStyle = '#39424F'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(jx, jy); c.lineTo(jx + dx * R * 0.8, jy + dy * R * 0.8); c.stroke();
  c.fillStyle = '#E8443A'; ell(c, jx + dx * R * 0.8, jy + dy * R * 0.8, 36, 36); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
  const set = (px, py) => { cur.held = true; cur.lastTouch = U.T; cur.dx = st <= 2 ? 0 : clamp((bx(px) - jx) / R, -1, 1); cur.dy = st >= 3 ? 0 : clamp((by(py) - jy) / R, -1, 1); };
  vhit(jx - R - 60, jy - R - 60, R * 2 + 120, R * 2 + 120, { down: set, move: set, up() { cur.held = false; cur.lastTouch = U.T; } });
  A.engine('prop', 0.5);
}
const DRAWERS = { vinge: drawVinge, propell: drawPropell, jet: drawJet, ror: drawRor };

// ---------- Menyen ----------
const MENU_ICON = {
  vinge(x, y, s) { c.save(); c.translate(x - 500 * s / 520, y - 250 * s / 520); c.scale(s / 520, s / 520); wingPath(); c.fillStyle = '#E8443A'; c.fill(); c.restore(); arrow(x, y - s * 0.12, x, y - s * 0.42, '#3BB273', s * 0.09); },
  propell(x, y, s) { propFront(x, y, s * 0.36, U.T * 1.5, 1); },
  jet(x, y, s) { ART.flame(c, x - s * 0.18, y, s * 0.26, s * 0.1, U.T, false); c.fillStyle = '#E9EDF2'; rr(c, x - s * 0.2, y - s * 0.16, s * 0.56, s * 0.32, s * 0.12); c.fill(); c.strokeStyle = 'rgba(30,35,60,.4)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#2F6FD0'; rr(c, x + s * 0.24, y - s * 0.16, s * 0.12, s * 0.32, s * 0.06); c.fill(); c.fillStyle = '#2B2F38'; ell(c, x + s * 0.33, y, s * 0.04, s * 0.13); c.fill(); },
  ror(x, y, s) { c.fillStyle = 'rgba(30,35,60,.5)'; ell(c, x, y + s * 0.1, s * 0.3, s * 0.3); c.fill(); const a = Math.sin(U.T * 2) * 0.5; c.strokeStyle = '#39424F'; c.lineWidth = s * 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + s * 0.1); c.lineTo(x + Math.sin(a) * s * 0.3, y + s * 0.1 - Math.cos(a) * s * 0.3); c.stroke(); c.fillStyle = '#E8443A'; ell(c, x + Math.sin(a) * s * 0.3, y + s * 0.1 - Math.cos(a) * s * 0.3, s * 0.13, s * 0.13); c.fill(); }
};
function bg() { const g = c.createLinearGradient(0, 0, 0, V.H); g.addColorStop(0, '#8FD3FA'); g.addColorStop(1, '#E6F6FF'); c.fillStyle = g; c.fillRect(0, 0, V.W, V.H); }
U.scenes.explainMenu = {
  enter() { A.engineStop(); A.say('explain_menu'); },
  draw() {
    const { W, H, safe } = V, m = Math.max(10, Math.min(W, H) * 0.03), b = clamp(Math.min(W, H) * 0.15, 56, 100);
    bg();
    const top = safe.top + b + m * 2, bot = H - safe.bottom - m, aw = W - safe.left - safe.right - m * 2, ah = bot - top;
    const cols = aw > ah * 2.2 ? 4 : aw > ah * 0.7 ? 2 : 1, rows = 4 / cols;
    const cs = Math.min((aw - m * (cols - 1)) / cols, (ah - m * (rows - 1)) / rows);
    const x0 = (W - cs * cols - m * (cols - 1)) / 2, y0 = top + (ah - cs * rows - m * (rows - 1)) / 2;
    FLY.EXPLAINS.forEach((e, i) => {
      const x = x0 + (i % cols) * (cs + m), y = y0 + Math.floor(i / cols) * (cs + m);
      button(x, y, cs, cs, { id: 'ex_' + e.id, r: cs * 0.16, draw: (cx, cy, s) => MENU_ICON[e.id](cx, cy, s), tap() { A.sfx.pop(); U.go('explain', e.id); } });
    });
    button(safe.left + m, safe.top + m, b, b, { id: 'back', draw: (x, y, s) => ART.ICON.home(c, x, y, s), tap() { A.sfx.tap(); U.go('home'); } });
    c.save(); c.translate(W / 2, safe.top + m + b / 2); ART.ICON.bulb(c, -b * 0.3, 0, b); text('?', b * 0.3, 2, b * 0.6, '#FF8A2A', { stroke: '#fff' }); c.restore();
  }
};
U.scenes.explain = {
  enter(id) { open(id); },
  leave() { A.engineStop(); A.stopVoice(); },
  draw(t, dt) {
    const { W, H, safe } = V, m = Math.max(8, Math.min(W, H) * 0.025), b = clamp(Math.min(W, H) * 0.15, 54, 96);
    bg();
    const top = safe.top + m, bot = H - safe.bottom - b - m * 2, aw = W - safe.left - safe.right - m * 2, ah = bot - top - (H > W ? b + m : 0);
    const s = Math.min(aw / 1000, ah / 560);
    box = { s, ox: (W - 1000 * s) / 2, oy: top + (H > W ? b + m : 0) + (ah - 560 * s) / 2 };
    c.save(); rr(c, box.ox, box.oy, 1000 * s, 560 * s, 26 * s); c.fillStyle = '#CDEBFC'; c.fill(); c.clip();
    c.translate(box.ox, box.oy); c.scale(s, s);
    DRAWERS[cur.id](t, dt);
    c.restore();
    c.strokeStyle = '#fff'; c.lineWidth = 5; rr(c, box.ox, box.oy, 1000 * s, 560 * s, 26 * s); c.stroke();
    // knapper: tilbake, hør igjen, forrige, neste
    const by0 = H - safe.bottom - b - m;
    button(safe.left + m, H > W ? top : by0, b, b, { id: 'back', draw: (x, y, z) => ART.ICON.back(c, x, y, z), tap() { A.sfx.tap(); U.go('explainMenu'); } });
    button(W - safe.right - m - b, H > W ? top : by0, b, b, { id: 'again', draw: (x, y, z) => ART.ICON.sound(c, x, y, z, false), tap() { A.say(cur.id + '_' + cur.step); } });
    const cx = W / 2, nb = b * 1.25;
    if (cur.step > 1) button(cx - nb * 1.9, by0, nb, b, { id: 'prev', bg: '#2F6FD0', draw: (x, y, z) => ART.ICON.prev(c, x, y, z), tap() { step(-1); } });
    const last = cur.step === cur.steps;
    button(cx + nb * 0.9, by0, nb, b, { id: 'next', bg: last ? '#FF8A2A' : '#3BB273', pulse: !last && !A.speaking() && U.T - cur.t0 > 3, draw: (x, y, z) => (last ? ART.ICON.home(c, x, y, z) : ART.ICON.next(c, x, y, z)), tap() { if (last) { A.sfx.tap(); U.go('explainMenu'); } else step(1); } });
    for (let i = 1; i <= cur.steps; i++) { c.fillStyle = i === cur.step ? '#FF8A2A' : 'rgba(43,33,64,.25)'; ell(c, cx + (i - (cur.steps + 1) / 2) * b * 0.3, by0 + b / 2, i === cur.step ? b * 0.1 : b * 0.07, i === cur.step ? b * 0.1 : b * 0.07); c.fill(); }
    U.drawParts();
  }
};
FLY.explain = { get cur() { return cur; }, get box() { return box; }, step };
})();
