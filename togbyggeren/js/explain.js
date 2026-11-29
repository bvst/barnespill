'use strict';
/* Togbyggeren – «Hvordan virker det?»: levende tegninger som viser hvordan ting fungerer, steg for steg. */
(function () {
const U = TB.ui, A = TB.audio, ART = TB.art;
const { c, V, text, button, clamp, rnd } = U;
const { ell, rr, TAU } = ART;

let cur = null;     // { id, step, steps, back, ...tilstand }
let menuBack = 'world';
const BYID = {}; for (const e of TB.EXPLAINS) BYID[e.id] = e;

function open(id) {
  const e = BYID[id];
  cur = { id, step: 1, steps: e.steps, t0: U.T, th: 0, fire: 0.8, power: true, k: 0, flange: true, dx: 0, fall: 0, sw: 0, train: null, logs: [], planks: 0, cars: [] };
  A.say(id + '_1');
}
function step(d) {
  const n = clamp(cur.step + d, 1, cur.steps);
  if (n === cur.step) { A.say(cur.id + '_' + cur.step); return; }
  cur.step = n; cur.t0 = U.T;
  A.sfx.tap(); A.say(cur.id + '_' + n);
}

// Felles: tegneflaten er 1000 x 560 «punkter», skalert inn i området.
let box = { ox: 0, oy: 0, s: 1 };
const vx = (x) => box.ox + x * box.s, vy = (y) => box.oy + y * box.s;
function vhit(x, y, w, h, opt) { U.hitRect(vx(x), vy(y), w * box.s, h * box.s, opt); }
// lysende ramme rundt delen som forklares, med nummer
function glow(x, y, w, h, n, t) {
  const a = 0.55 + Math.sin(t * 5) * 0.35;
  c.save();
  c.strokeStyle = 'rgba(255,210,40,' + a + ')'; c.lineWidth = 10; c.setLineDash([22, 12]); c.lineDashOffset = -t * 40;
  rr(c, x, y, w, h, 22); c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#FFD23F'; ell(c, x + 4, y + 4, 26, 26); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
  text(String(n), x + 4, y + 6, 32, '#2B2140');
  c.restore();
}
function bigButton(x, y, r, bg, draw, fn, pulse) {
  const k = pulse ? 1 + Math.sin(U.T * 5) * 0.06 : 1;
  c.fillStyle = 'rgba(0,0,0,.18)'; ell(c, x, y + 6, r * k, r * k); c.fill();
  c.fillStyle = bg; ell(c, x, y, r * k, r * k); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
  draw(x, y, r);
  vhit(x - r, y - r, r * 2, r * 2, { tap: fn });
}
function flame(x, y, w, h, t, k) {
  for (let i = 0; i < 5; i++) {
    const fx = x + (i + 0.5) * w / 5, fh = h * (0.5 + 0.5 * Math.abs(Math.sin(t * 9 + i * 1.7))) * (0.4 + 0.6 * k);
    c.fillStyle = '#FF7A1A'; c.beginPath(); c.moveTo(fx - w / 9, y); c.quadraticCurveTo(fx - w / 14, y - fh * 0.6, fx, y - fh); c.quadraticCurveTo(fx + w / 14, y - fh * 0.6, fx + w / 9, y); c.fill();
    c.fillStyle = '#FFD23F'; c.beginPath(); c.moveTo(fx - w / 18, y); c.quadraticCurveTo(fx, y - fh * 0.5, fx + w / 18, y); c.fill();
  }
}
function rails(y, t, speed) {
  c.fillStyle = '#8A6A44'; c.fillRect(-200, y + 6, 1400, 26);
  c.fillStyle = '#5E4630';
  const off = ((t * speed) % 80 + 80) % 80;
  for (let x = -200 - off; x < 1200; x += 80) c.fillRect(x, y + 4, 40, 30);
  c.fillStyle = '#9AA1A8'; c.fillRect(-200, y - 4, 1400, 12);
  c.fillStyle = '#C9CED4'; c.fillRect(-200, y - 4, 1400, 4);
}

// ---------- 1. Damplokomotivet ----------
function drawDamp(t, dt) {
  const st = cur;
  st.fire = Math.max(0.2, st.fire - dt * 0.04);
  const w = st.fire * 3.2;
  st.th += w * dt;
  const th = st.th;
  rails(470, t, -w * 60);
  const col = (TB.S.trains[0].loco.type === 'damp' ? TB.S.trains[0].loco.color : '#E8443A');
  // ramme og førerhus
  c.fillStyle = col; rr(c, 70, 110, 240, 330, 16); c.fill();
  c.fillStyle = ART.shade(col, -0.3); rr(c, 56, 92, 268, 30, 12); c.fill();
  c.fillStyle = '#BFE6FF'; rr(c, 100, 150, 90, 80, 10); c.fill();
  c.fillStyle = '#3A2A20'; rr(c, 140, 280, 170, 120, 12); c.fill();      // ildsted
  flame(150, 395, 150, 100, t, st.fire / 1.2);
  // kullhaug
  for (let i = 0; i < 7; i++) { c.fillStyle = '#222'; ell(c, 96 + (i % 4) * 14, 418 - Math.floor(i / 4) * 12, 12, 10); c.fill(); }
  // kjelen i snitt
  c.fillStyle = '#2E2E36'; rr(c, 300, 190, 500, 220, 100); c.fill();
  c.save(); rr(c, 316, 206, 468, 188, 90); c.clip();
  c.fillStyle = '#F2F6FA'; c.fillRect(300, 190, 500, 220);
  c.fillStyle = '#5BB8E8'; c.fillRect(300, 280 + Math.sin(t * 3) * 3, 500, 140);
  c.strokeStyle = '#FF8A2A'; c.lineWidth = 8; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(300, 300 + i * 24); c.lineTo(790, 300 + i * 24); c.stroke(); }
  const nb = Math.round(6 + st.fire * 14);
  for (let i = 0; i < nb; i++) {
    const bx = 330 + ART.hash(i) * 440, by = 400 - ((t * (40 + st.fire * 80) + ART.hash(i + 9) * 140) % 130);
    c.strokeStyle = '#fff'; c.lineWidth = 3; ell(c, bx, by, 6, 6); c.stroke();
  }
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, 340 + i * 95 + Math.sin(t * 2 + i) * 20, 240 + Math.sin(t * 3 + i) * 8, 30, 14); c.fill(); }
  c.restore();
  // skorstein og dom
  c.fillStyle = '#1A1A1E'; rr(c, 700, 110, 50, 90, 6); c.fill(); c.fillRect(690, 100, 70, 18);
  c.fillStyle = '#D4A93A'; rr(c, 540, 160, 60, 40, 20); c.fill();
  // damprør fra dommen ned til sylinderen
  c.strokeStyle = '#8A9097'; c.lineWidth = 16; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(570, 170); c.lineTo(570, 140); c.lineTo(860, 140); c.lineTo(860, 372); c.stroke();
  const flow = (t * w * 60) % 40;
  c.fillStyle = '#fff';
  for (let d = flow; d < 30 + 290 + 232; d += 40) {
    let px, py;
    if (d < 30) { px = 570; py = 170 - d; } else if (d < 320) { px = 570 + (d - 30); py = 140; } else { px = 860; py = 140 + (d - 320); }
    ell(c, px, py, 5, 5); c.fill();
  }
  // sylinder i snitt med stempel
  const R1 = 35, L = 170;
  const pinx = 600 + Math.cos(th) * R1, piny = 400 + Math.sin(th) * R1;
  const hx = pinx + Math.sqrt(L * L - (piny - 400) ** 2);
  c.fillStyle = '#5A5F66'; rr(c, 770, 368, 140, 64, 10); c.fill();
  c.fillStyle = '#DDE3E8'; c.fillRect(780, 376, 120, 48);
  const px = hx + 70;
  c.fillStyle = 'rgba(255,255,255,.8)';
  if (Math.sin(th) > 0) c.fillRect(px + 8, 378, 900 - px - 8, 44); else c.fillRect(782, 378, Math.max(0, px - 782 - 8), 44);
  c.fillStyle = '#C0392B'; c.fillRect(px - 8, 376, 16, 48);
  c.strokeStyle = '#B0B0B0'; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx, 400); c.lineTo(px, 400); c.stroke();
  // hjul
  ART.wheel(c, 420, 400, 70, th, col === '#E8443A' ? '#2F7FE0' : '#E8443A');
  ART.wheel(c, 600, 400, 70, th, col === '#E8443A' ? '#2F7FE0' : '#E8443A');
  ART.wheel(c, 225, 438, 32, th * 2.2, '#555');
  c.strokeStyle = '#D0D0D0'; c.lineWidth = 12;
  c.beginPath(); c.moveTo(420 + Math.cos(th) * R1, 400 + Math.sin(th) * R1); c.lineTo(pinx, piny); c.stroke();
  c.strokeStyle = '#EDEDED'; c.lineWidth = 12;
  c.beginPath(); c.moveTo(pinx, piny); c.lineTo(hx, 400); c.stroke();
  c.fillStyle = '#555'; ell(c, hx, 400, 10, 10); c.fill(); ell(c, pinx, piny, 8, 8); c.fill();
  // røyk i takt med stempelet
  st.puff = (st.puff || 0) + w * dt;
  if (st.puff > Math.PI) { st.puff = 0; A.sfx.chug(0.8); U.addPart({ type: 'smoke', x: vx(725), y: vy(95), vx: rnd(-20, 20) * box.s, vy: -120 * box.s, life: 1.4, size: 26 * box.s, col: '#F4F4F4' }); }
  // steg
  if (st.step === 1) glow(130, 270, 190, 140, 1, t);
  if (st.step === 2) glow(290, 180, 520, 240, 2, t);
  if (st.step === 3) glow(760, 130, 160, 310, 3, t);
  if (st.step === 4) glow(340, 320, 350, 160, 4, t);
  bigButton(80, 492, 46, '#FF8A2A', (x, y, r) => { flame(x - r * 0.5, y + r * 0.45, r, r * 0.9, t, 1); }, () => {
    st.fire = Math.min(1.6, st.fire + 0.35); A.sfx.thunk();
    for (let i = 0; i < 4; i++) U.addPart({ type: 'dust', x: vx(100 + i * 10), y: vy(400), vx: (80 + i * 30) * box.s, vy: -160 * box.s, g: 500 * box.s, life: 0.6, size: 16 * box.s, col: '#222' });
    if (st.fire > 1.3) A.sfx.whistle();
  }, st.step === 4);
}

// ---------- 2. Ellokomotivet ----------
function drawEl(t, dt) {
  const st = cur;
  st.k = clamp(st.k + (st.power ? dt * 0.8 : -dt * 0.6), 0, 1);
  const w = st.k * 4;
  st.th += w * dt;
  const th = st.th;
  rails(470, t, -w * 60);
  // ledningen over sporet
  c.strokeStyle = '#555'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-100, 60); c.lineTo(1100, 60); c.stroke();
  c.fillStyle = '#777'; c.fillRect(-20, 30, 14, 440); c.fillRect(1006, 30, 14, 440);
  const col = '#2F7FE0';
  c.fillStyle = col; rr(c, 150, 170, 700, 260, 40); c.fill();
  c.save(); rr(c, 170, 190, 660, 220, 30); c.clip();
  c.fillStyle = '#E6EEF6'; c.fillRect(150, 170, 700, 260);
  c.restore();
  c.fillStyle = '#BFE6FF'; rr(c, 180, 200, 80, 70, 10); c.fill(); rr(c, 740, 200, 80, 70, 10); c.fill();
  // strømavtaker
  c.strokeStyle = '#333'; c.lineWidth = 8; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(440, 170); c.lineTo(520, 115); c.lineTo(480, 64); c.stroke();
  c.beginPath(); c.moveTo(430, 64); c.lineTo(560, 64); c.stroke();
  // strømmen: gule prikker langs ledningen, ned avtakeren og til motoren
  const path = [[-100, 60], [480, 60], [480, 64], [520, 115], [440, 170], [440, 250], [500, 250], [500, 300]];
  const lens = []; let tot = 0;
  for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); lens.push(d); tot += d; }
  c.strokeStyle = '#C0392B'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(440, 170); c.lineTo(440, 250); c.lineTo(500, 250); c.lineTo(500, 290); c.stroke();
  if (st.power) {
    const off = (t * 220) % 50;
    for (let d = off; d < tot; d += 50) {
      let acc = 0, i = 0;
      while (i < lens.length - 1 && acc + lens[i] < d) { acc += lens[i]; i++; }
      const k = (d - acc) / lens[i];
      const px = path[i][0] + (path[i + 1][0] - path[i][0]) * k, py = path[i][1] + (path[i + 1][1] - path[i][1]) * k;
      c.fillStyle = '#FFD23F'; ell(c, px, py, 8, 8); c.fill();
      c.strokeStyle = '#FF9A00'; c.lineWidth = 2; c.stroke();
    }
    if (Math.random() < dt * 3) { for (let i = 0; i < 3; i++) U.addPart({ type: 'star', x: vx(480), y: vy(62), vx: rnd(-80, 80) * box.s, vy: rnd(-80, 20) * box.s, g: 0, life: 0.3, size: 8 * box.s, col: '#FFF27A' }); }
  }
  // motor (med spoler som snurrer) og tannhjul
  const mx = 500, my = 328;
  c.fillStyle = '#8A9097'; ell(c, mx, my, 60, 60); c.fill();
  c.fillStyle = '#C87533'; ell(c, mx, my, 48, 48); c.fill();
  c.save(); c.translate(mx, my); c.rotate(th * 2);
  c.fillStyle = '#5A5F66'; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); rr(c, -10, -44, 20, 44, 6); c.fill(); }
  c.restore();
  gear(mx, my, 22, 10, th * 2, '#666');
  gear(560, 400, 46, 20, -th + 0.15, '#888');
  ART.wheel(c, 560, 400, 70, -th, '#444');
  gear(560, 400, 46, 20, -th + 0.15, 'rgba(136,136,136,.75)');
  ART.wheel(c, 300, 400, 70, -th, '#444');
  ART.wheel(c, 780, 400, 70, -th, '#444');
  if (st.step === 1) glow(-40, 20, 1080, 80, 1, t);
  if (st.step === 2) glow(410, 50, 170, 140, 2, t);
  if (st.step === 3) glow(430, 260, 140, 140, 3, t);
  if (st.step === 4) glow(470, 310, 180, 180, 4, t);
  // strømbryter
  bigButton(80, 492, 46, st.power ? '#3FBF5F' : '#9AA1A8', (x, y, r) => {
    c.fillStyle = st.power ? '#FFF27A' : '#E0E0E0';
    c.beginPath(); c.moveTo(x + r * 0.1, y - r * 0.6); c.lineTo(x - r * 0.35, y + r * 0.08); c.lineTo(x - r * 0.02, y + r * 0.08); c.lineTo(x - r * 0.12, y + r * 0.6); c.lineTo(x + r * 0.35, y - r * 0.1); c.lineTo(x + r * 0.02, y - r * 0.1); c.closePath(); c.fill();
  }, () => { st.power = !st.power; A.sfx[st.power ? 'hum' : 'click'](); }, st.step === 4);
}
function gear(x, y, r, n, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r : r * 0.8; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 0, 0, r * 0.25, r * 0.25); c.fill();
  c.restore();
}

// ---------- 3. Sporvekselen ----------
const SW = { x: 500, py: 380, R: 520 };
function swPoint(route, d) {
  // route 0 = rett fram, 1 = svinger til høyre. d = avstand fra bunnen (y = 600).
  if (d < 220 || route === 0) return { x: SW.x, y: 600 - d, ang: -Math.PI / 2 };
  const a = (d - 220) / SW.R;
  return { x: SW.x + SW.R - Math.cos(a) * SW.R, y: SW.py - Math.sin(a) * SW.R, ang: -Math.PI / 2 + a };
}
function railPair(pts, gauge, colr) {
  for (const side of [-1, 1]) {
    c.strokeStyle = colr || '#8E959C'; c.lineWidth = 12; c.beginPath();
    pts.forEach((p, i) => { const nx = -Math.sin(p.ang), ny = Math.cos(p.ang); const x = p.x + nx * gauge * side, y = p.y + ny * gauge * side; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.stroke();
  }
}
function drawVeksel(t, dt) {
  const st = cur;
  c.fillStyle = '#9BD16C'; c.fillRect(-200, -100, 1400, 800);
  const route = st.sw;
  const pts = (r) => { const o = []; for (let d = 0; d <= 900; d += 20) o.push(swPoint(r, d)); return o; };
  // sviller
  for (const r of [0, 1]) for (const p of pts(r)) { c.save(); c.translate(p.x, p.y); c.rotate(p.ang); c.fillStyle = '#8A6A44'; c.fillRect(-6, -70, 12, 140); c.restore(); }
  railPair(pts(1 - route), 44, '#B9BEC4');
  railPair(pts(route), 44, '#7E858C');
  // tungene: to skinner som flytter seg like ved punktet
  const shift = (st.swk = (st.swk == null ? route : st.swk) + clamp(route - (st.swk == null ? route : st.swk), -dt * 4, dt * 4));
  c.strokeStyle = '#C0392B'; c.lineWidth = 12; c.lineCap = 'round';
  const heelY = SW.py - 150, tipY = SW.py + 10;
  c.beginPath(); c.moveTo(SW.x - 44 + 14 * shift, tipY); c.lineTo(SW.x - 44 + 6, heelY); c.stroke();
  c.beginPath(); c.moveTo(SW.x + 44 + 14 * shift - 14, tipY); c.lineTo(SW.x + 44, heelY); c.stroke();
  c.strokeStyle = '#555'; c.lineWidth = 8; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(SW.x - 44 + 14 * shift, tipY); c.lineTo(SW.x + 44 + 14 * shift - 14, tipY); c.lineTo(300, tipY); c.stroke();
  // spaken
  c.fillStyle = '#6B4A2E'; rr(c, 240, tipY - 30, 80, 60, 10); c.fill();
  c.save(); c.translate(280, tipY); c.rotate(-0.6 + shift * 1.2);
  c.strokeStyle = '#333'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -110); c.stroke();
  c.fillStyle = route ? '#3FBF5F' : '#E8443A'; ell(c, 0, -116, 22, 22); c.fill();
  c.restore();
  vhit(180, tipY - 160, 200, 220, { tap: () => { if (st.train) return; st.sw = 1 - st.sw; A.sfx.click(); } });
  // pil som viser veien
  const a = 0.5 + Math.sin(t * 4) * 0.3;
  c.save(); c.globalAlpha = a;
  const pa = swPoint(route, 470);
  c.translate(pa.x, pa.y); c.rotate(pa.ang + Math.PI / 2 - Math.PI / 2);
  ART.iconArrow(c, 0, 0, 120, 1, '#FFD23F');
  c.restore();
  // toget
  if (st.train) {
    st.train.d += dt * 260;
    const tr = TB.S.trains[0];
    const carsL = [Object.assign({ loco: true }, tr.loco)].concat(tr.wagons.slice(0, 2));
    let off = 0;
    carsL.forEach((car) => {
      const p1 = swPoint(st.train.route, st.train.d - off), p2 = swPoint(st.train.route, st.train.d - off - 110);
      c.save(); c.translate((p1.x + p2.x) / 2, (p1.y + p2.y) / 2); c.rotate(Math.atan2(p1.y - p2.y, p1.x - p2.x));
      ART.drawCarTop(c, car, 150); c.restore();
      off += 135;
    });
    if (st.train.d > 1400) st.train = null;
  }
  if (st.step === 1) glow(SW.x - 90, heelY - 30, 180, tipY - heelY + 70, 1, t);
  if (st.step === 2) glow(200, tipY - 170, 160, 220, 2, t);
  bigButton(880, 492, 50, '#3FBF5F', (x, y, r) => { c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); ART.drawCarTop(c, Object.assign({ loco: true }, TB.S.trains[0].loco), r * 1.3); c.restore(); }, () => {
    if (st.train) return; st.train = { d: -60, route: st.sw }; A.sfx[TB.S.trains[0].loco.type === 'damp' ? 'whistle' : 'horn']();
  }, st.step === 3);
}

// ---------- 4. Planovergangen ----------
function drawBom(t, dt) {
  const st = cur;
  c.fillStyle = '#9BD16C'; c.fillRect(-200, -100, 1400, 800);
  c.fillStyle = '#8A8F98'; c.fillRect(-200, 200, 1400, 160);
  c.fillStyle = '#F2F2F2'; for (let x = -180; x < 1200; x += 110) c.fillRect(x, 276, 60, 8);
  // jernbanen loddrett
  for (let y = -100; y < 700; y += 40) { c.fillStyle = '#8A6A44'; c.fillRect(430, y, 140, 14); }
  c.fillStyle = '#7E858C'; c.fillRect(452, -100, 12, 800); c.fillRect(536, -100, 12, 800);
  // følerne
  const sensors = [40, 540];
  for (const y of sensors) { c.fillStyle = '#FFD23F'; rr(c, 470, y - 14, 60, 28, 6); c.fill(); c.strokeStyle = '#B88A00'; c.lineWidth = 3; c.stroke(); }
  // toget kjører nedover
  if (st.train) {
    st.train.y += dt * 220;
    const tr = TB.S.trains[0];
    const carsL = [Object.assign({ loco: true }, tr.loco)].concat(tr.wagons.slice(0, 2));
    carsL.forEach((car, i) => { c.save(); c.translate(500, st.train.y - i * 135); c.rotate(Math.PI / 2); ART.drawCarTop(c, car, 150); c.restore(); });
    const head = st.train.y + 60, tail = st.train.y - (carsL.length - 1) * 135 - 60;
    if (head > sensors[0] && !st.closed) { st.closed = true; }
    if (tail > sensors[1] && st.closed) { st.closed = false; }
    if (tail > 700) st.train = null;
  }
  st.k = clamp(st.k + (st.closed ? dt * 1.2 : -dt * 1.0), 0, 1);
  const blink = (st.closed || st.k > 0.02) && Math.floor(t * 3) % 2 === 0;
  if (st.closed || st.k > 0.02) { st.bell = (st.bell || 0) - dt; if (st.bell <= 0) { st.bell = 0.45; A.sfx.bell(); } }
  // bilene stopper når bommen går ned
  if (!st.cars.length) st.cars = [{ lane: 0, x: -100, v: 120, col: '#E8443A' }, { lane: 0, x: -320, v: 120, col: '#F5C21B' }, { lane: 1, x: 1100, v: 120, col: '#2F7FE0' }, { lane: 1, x: 1350, v: 120, col: '#3BAA4A' }];
  for (const k of st.cars) {
    const dir = k.lane === 0 ? 1 : -1;
    const stop = dir > 0 ? 380 : 620;
    let target = 140;
    const front = k.x + dir * 50;
    if (st.k > 0.05 && (stop - front) * dir > -5 && (stop - front) * dir < 60) target = 0;
    for (const o of st.cars) if (o !== k && o.lane === k.lane && (o.x - k.x) * dir > 0 && (o.x - k.x) * dir < 140) target = 0;
    k.v += clamp(target - k.v, -500 * dt, 200 * dt);
    k.x += k.v * dir * dt;
    if (k.x > 1250) k.x = -250; if (k.x < -250) k.x = 1250;
    ART.drawCar(c, k.x, k.lane === 0 ? 245 : 315, 260, dir, k.col);
  }
  // bommer og lys
  for (const side of [-1, 1]) {
    const px = side < 0 ? 400 : 600, py = side < 0 ? 190 : 370;
    const ang = side < 0 ? Math.PI - (Math.PI / 2) * st.k : -(Math.PI / 2) * st.k;
    c.save(); c.translate(px, py); c.rotate(ang);
    c.fillStyle = '#fff'; rr(c, 0, -10, 175, 20, 10); c.fill();
    c.fillStyle = '#E8443A'; for (let i = 0; i < 4; i++) c.fillRect(25 + i * 40, -10, 20, 20);
    c.restore();
    c.fillStyle = '#333'; ell(c, px, py, 22, 22); c.fill();
    c.fillStyle = blink ? '#FF3B2F' : '#5A1E1A'; ell(c, px, py, 15, 15); c.fill();
    if (blink) { c.fillStyle = 'rgba(255,60,40,.3)'; ell(c, px, py, 40, 40); c.fill(); }
  }
  if (st.step === 1) glow(360, 170, 280, 220, 1, t);
  if (st.step === 2) { glow(360, 150, 80, 80, 2, t); glow(560, 330, 80, 80, 2, t); }
  if (st.step === 3) glow(220, 160, 560, 240, 3, t);
  bigButton(880, 492, 50, '#3FBF5F', (x, y, r) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 2); ART.drawCarTop(c, Object.assign({ loco: true }, TB.S.trains[0].loco), r * 1.3); c.restore(); }, () => {
    if (st.train) return; st.train = { y: -200 }; A.sfx[TB.S.trains[0].loco.type === 'damp' ? 'whistle' : 'horn']();
  }, st.step === 4);
}

// ---------- 5. Hjulet og flensen ----------
function drawHjul(t, dt) {
  const st = cur;
  c.fillStyle = '#DFF3FF'; c.fillRect(-200, -100, 1400, 800);
  c.fillStyle = '#8A6A44'; c.fillRect(150, 440, 700, 50);
  // skinnene i snitt (som en I)
  for (const rx of [330, 670]) {
    c.fillStyle = '#8E959C';
    c.fillRect(rx - 30, 380, 60, 22); c.fillRect(rx - 10, 400, 20, 30); c.fillRect(rx - 40, 428, 80, 14);
    c.fillStyle = '#C9CED4'; c.fillRect(rx - 30, 380, 60, 6);
  }
  // hjulparet svaier som i svinger
  if (st.fall > 0) st.fall += dt;
  const sway = Math.sin(t * 2.2) * (st.flange ? 26 : 26 + Math.min(80, (t - st.t0) * 30));
  let dx = st.flange ? clamp(sway, -16, 16) : sway;
  if (st.flange && Math.abs(sway) > 16 && !st.hit) { st.hit = true; A.sfx.clack(2); }
  if (Math.abs(sway) < 10) st.hit = false;
  if (!st.flange && Math.abs(dx) > 40 && !st.fall) { st.fall = 0.01; st.fallDir = Math.sign(dx); A.sfx.oops(); A.say('oops'); }
  let rot = 0, drop = 0;
  if (st.fall) { dx = st.fallDir * (40 + st.fall * 120); rot = st.fallDir * Math.min(0.5, st.fall * 0.8); drop = Math.min(60, st.fall * st.fall * 200); if (st.fall > 2.6) { st.fall = 0; st.flange = true; st.t0 = U.T; } }
  c.save(); c.translate(500 + dx, drop); c.rotate(rot);
  // vognbunn
  c.fillStyle = '#E8443A'; rr(c, -330, 80, 660, 90, 16); c.fill();
  c.fillStyle = '#333'; c.fillRect(-200, 170, 400, 22);
  // aksling
  c.fillStyle = '#666'; c.fillRect(-200, 262, 400, 18);
  for (const wx of [-170, 170]) {
    c.fillStyle = '#2A2A2A'; rr(c, wx - 34, 160, 68, 220, 10); c.fill();       // hjulet sett forfra
    c.fillStyle = '#555'; rr(c, wx - 28, 166, 56, 208, 8); c.fill();
    if (st.flange) {
      const fx = wx < 0 ? wx + 30 : wx - 44;                                       // flensen på innsiden
      c.fillStyle = st.step >= 2 ? '#FFD23F' : '#444'; rr(c, fx, 150, 14, 250, 6); c.fill();
    }
  }
  c.restore();
  if (st.step === 2 && st.flange && !st.fall) { glow(290 + dx, 130, 110, 300, 2, t); glow(560 + dx, 130, 110, 300, 2, t); }
  bigButton(880, 492, 50, st.flange ? '#3FBF5F' : '#E8443A', (x, y, r) => {
    c.fillStyle = '#2A2A2A'; rr(c, x - r * 0.2, y - r * 0.55, r * 0.4, r * 1.1, 6); c.fill();
    if (st.flange) { c.fillStyle = '#FFD23F'; rr(c, x + r * 0.14, y - r * 0.68, r * 0.14, r * 1.36, 4); c.fill(); }
    else { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + r * 0.25, y - r * 0.4); c.lineTo(x + r * 0.55, y + r * 0.4); c.stroke(); }
  }, () => { if (st.fall) return; st.flange = !st.flange; st.t0 = U.T; A.sfx.tap(); }, st.step === 3);
}

// ---------- 6. Sagbruket ----------
function drawSag(t, dt) {
  const st = cur;
  c.fillStyle = '#E8CFA0'; c.fillRect(-200, -100, 1400, 800);
  c.fillStyle = '#B98A52'; c.fillRect(-200, 440, 1400, 300);
  // transportbånd
  c.fillStyle = '#555'; rr(c, 40, 380, 920, 30, 15); c.fill();
  for (let x = 60; x < 950; x += 40) { c.fillStyle = '#888'; ell(c, x, 395, 11, 11); c.fill(); }
  // sagbladet
  const cutting = st.logs.some((l) => l.x > 360 && l.x < 560);
  ART.sawBlade(c, 500, 330, 130, t * (cutting ? 14 : 3));
  c.fillStyle = '#6B4A2E'; c.fillRect(490, 330, 20, 120);
  if (cutting && Math.random() < dt * 30) U.addPart({ type: 'dust', x: vx(500 + rnd(-20, 20)), y: vy(370), vx: rnd(-200, 200) * box.s, vy: rnd(-260, -80) * box.s, g: 400 * box.s, life: 0.8, size: 10 * box.s, col: '#F0D296' });
  if (cutting) { st.sawS = (st.sawS || 0) - dt; if (st.sawS <= 0) { st.sawS = 0.55; A.sfx.saw(); } }
  // stokker og planker
  for (const l of st.logs) {
    l.x += dt * 130;
    const cut = clamp((l.x - 380) / 220, 0, 1);
    if (cut < 1) {
      c.save(); c.beginPath(); c.rect(Math.max(l.x - 140, 500), 0, 1000, 600); c.clip();
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.fillRect(l.x - 140, 300 + i * 20, 280, 18); }
      c.restore();
      c.save(); c.beginPath(); c.rect(-200, 0, Math.max(0, 500 - (-200)), 600); c.clip();
      c.fillStyle = '#8A5A30'; rr(c, l.x - 140, 300, 280, 80, 40); c.fill();
      c.fillStyle = '#E2B47A'; ell(c, l.x + 140, 340, 24, 38); c.fill();
      c.restore();
    } else {
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.fillRect(l.x - 140, 300 + i * 20, 280, 18); }
    }
    if (l.x > 1000 && !l.done) { l.done = true; st.planks++; A.sfx.thunk(); }
  }
  st.logs = st.logs.filter((l) => l.x < 1200);
  // plankestabel og et hus som vokser
  for (let i = 0; i < Math.min(8, st.planks * 2); i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.fillRect(860, 430 - i * 14, 130, 12); }
  if (st.planks > 0) { c.save(); c.translate(920, 210); const k = Math.min(1, st.planks / 3); c.scale(k, k); ART.drawCargoIcon(c, 'hus', 0, 0, 160); c.restore(); }
  if (st.step === 1) glow(20, 260, 360, 170, 1, t);
  if (st.step === 2) glow(350, 180, 300, 300, 2, t);
  if (st.step === 3) glow(820, 100, 200, 360, 3, t);
  bigButton(100, 492, 50, '#9C6A3C', (x, y, r) => { ART.drawCargoIcon(c, 'tommer', x, y, r * 1.1); }, () => {
    if (st.logs.some((l) => l.x < 160)) return;
    st.logs.push({ x: -150 }); A.sfx.thunk();
  }, st.step === 3);
}

const DRAW = { damp: drawDamp, el: drawEl, veksel: drawVeksel, bom: drawBom, hjul: drawHjul, sag: drawSag };

// Små bilder på menyen
function thumb(id, x, y, s, t) {
  c.save(); c.translate(x, y);
  if (id === 'damp' || id === 'el') {
    const k = s / 300;
    ART.drawCarSide(c, { loco: true, type: id, color: id === 'damp' ? '#E8443A' : '#2F7FE0' }, -115 * k, 110 * k, k, t * 2, {});
  } else if (id === 'veksel') {
    const k = s * 0.8;
    c.translate(-k / 2, -k / 2);
    ART.drawPiece(c, { routes: [[2, 0], [2, 1]], kind: 'track', state: Math.floor(t / 1.5) % 2 }, k, { t });
  } else if (id === 'bom') {
    const k = s * 0.8;
    c.translate(-k / 2, -k / 2);
    c.fillStyle = '#9BD16C'; c.fillRect(0, 0, k, k);
    c.fillStyle = '#8A8F98'; c.fillRect(0, k * 0.2, k, k * 0.6);
    ART.drawPiece(c, { routes: [[0, 2]], kind: 'track', state: 0 }, k, {});
    ART.drawCrossing(c, k, (Math.sin(t * 1.5) + 1) / 2, t);
  } else if (id === 'hjul') {
    c.fillStyle = '#2A2A2A'; ell(c, 0, 0, s * 0.36, s * 0.36); c.fill();
    c.fillStyle = '#FFD23F'; c.lineWidth = s * 0.06; c.strokeStyle = '#FFD23F'; ell(c, 0, 0, s * 0.4, s * 0.4); c.stroke();
    ART.wheel(c, 0, 0, s * 0.33, t, '#C0392B');
    c.fillStyle = '#8E959C'; c.fillRect(-s * 0.45, s * 0.36, s * 0.9, s * 0.08);
  } else if (id === 'sag') {
    ART.sawBlade(c, 0, 0, s * 0.36, t * 3);
    ART.drawCargoIcon(c, 'planker', s * 0.05, s * 0.3, s * 0.5);
  }
  c.restore();
}

const explain = {
  enter(arg) {
    cur = null; menuBack = 'world';
    if (arg && arg.id) { open(arg.id); menuBack = arg.back || 'world'; cur.back = arg.back; }
    else A.say('explain_menu');
  },
  leave() { A.stopVoice(); cur = null; },
  draw(t, dt) {
    const { W, H, safe } = V;
    c.fillStyle = '#FFF3D6'; c.fillRect(0, 0, W, H);
    const bh = clamp(Math.min(W, H) * 0.12, 54, 84);
    const top = safe.top + 10;
    if (!cur) {
      button(safe.left + 10, top, bh, bh, { id: 'xback', draw: (x, y, z) => ART.iconArrow(c, x, y, z * 0.62, -1, '#2B2140'), tap: () => { A.sfx.tap(); U.go(menuBack); } });
      // menyen: seks kort
      const x0 = safe.left + 16, x1 = W - safe.right - 16, y0 = top + bh + 14, y1 = H - safe.bottom - 16;
      const cols = (x1 - x0) > (y1 - y0) * 1.2 ? 3 : 2, rows = Math.ceil(TB.EXPLAINS.length / cols);
      const cw = (x1 - x0 - (cols - 1) * 14) / cols, ch = (y1 - y0 - (rows - 1) * 14) / rows;
      TB.EXPLAINS.forEach((e, i) => {
        const x = x0 + (i % cols) * (cw + 14), y = y0 + Math.floor(i / cols) * (ch + 14);
        button(x, y, cw, ch, { id: 'ex_' + e.id, r: 24, draw: (cx, cy) => thumb(e.id, cx, cy, Math.min(cw, ch) * 0.9, t), tap: () => { A.sfx.pop(); open(e.id); } });
      });
      return;
    }
    // bildet
    const navH = bh;
    const area = { x: safe.left + 10, y: top + bh + 10, w: W - safe.left - safe.right - 20, h: H - safe.bottom - 20 - navH - 10 - (top + bh + 10) };
    box.s = Math.min(area.w / 1000, area.h / 560);
    box.ox = area.x + (area.w - 1000 * box.s) / 2; box.oy = area.y + (area.h - 560 * box.s) / 2;
    c.save();
    c.beginPath(); rr(c, area.x, area.y, area.w, area.h, 24); c.clip();
    c.fillStyle = '#DFF3FF'; c.fillRect(area.x, area.y, area.w, area.h);
    c.translate(box.ox, box.oy); c.scale(box.s, box.s);
    DRAW[cur.id](t, dt);
    c.restore();
    U.drawParts();
    // knapper: tilbake, forrige, steg, neste, si igjen
    button(safe.left + 10, top, bh, bh, { id: 'xback', draw: (x, y, z) => ART.iconArrow(c, x, y, z * 0.62, -1, '#2B2140'),
      tap: () => { A.sfx.tap(); if (cur.back) U.go(cur.back); else { cur = null; A.stopVoice(); } } });
    button(W - safe.right - 10 - bh, top, bh, bh, { id: 'xsay', draw: (x, y, z) => ART.iconSound(c, x, y, z * 0.55, true), tap: () => A.say(cur.id + '_' + cur.step) });
    const by = H - safe.bottom - 10 - navH;
    const dots = cur.steps, ds = navH * 0.5;
    const totalW = bh * 2 + 40 + dots * (ds + 14);
    let x = W / 2 - totalW / 2;
    button(x, by, bh, navH, { id: 'xprev', dim: cur.step === 1, draw: (xx, yy, z) => ART.iconArrow(c, xx, yy, z * 0.6, -1, '#FF8A2A'), tap: () => step(-1) });
    x += bh + 20;
    for (let i = 1; i <= dots; i++) {
      const on = i === cur.step;
      c.fillStyle = on ? '#FFD23F' : '#FFFFFF'; ell(c, x + ds / 2, by + navH / 2, ds / 2, ds / 2); c.fill();
      c.strokeStyle = on ? '#B88A00' : '#DDD'; c.lineWidth = 3; c.stroke();
      text(String(i), x + ds / 2, by + navH / 2 + 1, ds * 0.6, '#2B2140');
      const n = i;
      U.hitRect(x - 7, by, ds + 14, navH, { tap: () => step(n - cur.step) });
      x += ds + 14;
    }
    x += 6;
    const last = cur.step === cur.steps;
    button(x, by, bh, navH, { id: 'xnext', bg: last ? '#FFFAF0' : '#FF8A2A', dim: last, draw: (xx, yy, z) => ART.iconArrow(c, xx, yy, z * 0.6, 1, last ? '#FF8A2A' : '#fff'), tap: () => step(1) });
  }
};

U.scenes.explain = explain;
TB.explain = { get cur() { return cur; }, open, step };
})();
