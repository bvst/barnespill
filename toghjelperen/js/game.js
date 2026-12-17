'use strict';
/* Toghjelperen – selve spillet: kartet over banene, strekningene, trykk og dra, kameraet og toget. */
(function () {
const Art = TH.art, A = TH.audio, TAU = Math.PI * 2;
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = '#2b2140';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
TH.timeScale = 1;

// ---------- Lagring ----------
const KEY = 'toghjelperen_v1';
let S = { done: {}, told: {}, muted: false };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.done) S = Object.assign(S, s); } catch (e) { /* ingen lagring */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* privat modus */ } };
A.setMuted(!!S.muted);

// ---------- Lerret ----------
const cv = document.getElementById('game'), c = cv.getContext('2d');
const probe = document.getElementById('safe');
let W = 0, H = 0, DPR = 1, safe = { t: 0, r: 0, b: 0, l: 0 };
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const cs = getComputedStyle(probe);
  safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
window.addEventListener('resize', resize);
resize();

function text(str, x, y, size, col, opt) {
  opt = opt || {};
  c.font = (opt.weight || 900) + ' ' + Math.round(size) + 'px ' + FONT;
  c.textAlign = opt.align || 'center'; c.textBaseline = 'middle';
  if (opt.stroke) { c.lineWidth = size * 0.22; c.strokeStyle = opt.stroke; c.lineJoin = 'round'; c.strokeText(str, x, y); }
  c.fillStyle = col; c.fillText(str, x, y);
}
// Trykkbare knapper (bygges på nytt for hvert bilde)
let hits = [], pressId = null;
function roundBtn(id, x, y, r, bg, draw, tap) {
  const down = pressId === id;
  c.fillStyle = 'rgba(0,0,0,.2)'; Art.circ(c, x, y + r * 0.12, r); c.fill();
  c.fillStyle = bg; Art.circ(c, x, y + (down ? r * 0.08 : 0), r); c.fill();
  draw(x, y + (down ? r * 0.08 : 0), r);
  hits.push({ id, x: x - r - 6, y: y - r - 6, w: r * 2 + 12, h: r * 2 + 12, tap });
}
// Konfetti og stjerner (i piksler) og røyk (på kartet)
let parts = [], smoke = [];
function confetti(x, y, n) {
  const cols = ['#E8443A', '#FFD23F', '#2E86DE', '#1FA36B', '#FF8A2A', '#B58CFF'];
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(80, 420);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 220, g: 500, age: 0, life: rnd(1, 2), size: rnd(7, 13), rot: rnd(0, TAU), vr: rnd(-8, 8), col: cols[i % cols.length], star: i % 4 === 0 });
  }
}
function drawParts(dt) {
  for (const p of parts) {
    p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    c.save(); c.globalAlpha = clamp((p.life - p.age) / 0.4, 0, 1); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col;
    if (p.star) { Art.star(c, 0, 0, p.size * 0.8); c.fill(); } else c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    c.restore();
  }
  parts = parts.filter((p) => p.age < p.life);
}

let scene = 'menu', T = 0;
let L = null;       // strekningen som spilles nå

// =====================================================================
// Kartet over banene (forsiden i spillet)
// =====================================================================
const nextLeg = () => { const i = TH.LEGS.findIndex((l) => !S.done[l.n]); return i < 0 ? 0 : i; };
let menuScroll = 0, menuMax = 0, menuAuto = true;   // lista over banene kan dras opp og ned
function goMenu() {
  scene = 'menu'; L = null; parts = []; smoke = []; menuAuto = true;
  document.body.classList.add('title');
  A.stopVoice();
}
function drawMenu(t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#BFE6FF'); g.addColorStop(1, '#F3FBFF');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#A9DB7A'; c.beginPath(); c.ellipse(W * 0.25, H * 1.08, W * 0.6, H * 0.3, 0, 0, TAU); c.fill();
  c.fillStyle = '#9AD46B'; c.beginPath(); c.ellipse(W * 0.8, H * 1.1, W * 0.6, H * 0.28, 0, 0, TAU); c.fill();

  const titleH = clamp(H * 0.15, 46, 110), bottomH = clamp(H * 0.2, 70, 150);
  const top = safe.t + titleH, listH = H - top - bottomH - safe.b, rowH = clamp(listH / 3.2, 70, 124);
  const xl = safe.l + Math.max(34, W * 0.06), xr = W - safe.r - Math.max(34, W * 0.06);
  const nxt = nextLeg();
  menuMax = Math.max(0, rowH * TH.LINES.length + rowH * 0.15 - listH);
  if (menuAuto) { menuAuto = false; menuScroll = rowH * (TH.LEGS[nxt].line + 0.5) - listH / 2; }   // vis banen med neste strekning
  menuScroll = clamp(menuScroll, 0, menuMax);

  c.save(); c.beginPath(); c.rect(0, top, W, listH); c.clip();
  TH.LINES.forEach((line, li) => {
    const y = top + rowH * (li + 0.55) - menuScroll, n = line.cities.length, step = (xr - xl) / (n - 1);
    if (y < top - rowH || y > top + listH + rowH) return;
    const fs = clamp(Math.min(step * 0.17, rowH * 0.2), 10, 22);
    text(line.name, xl - 14, y - rowH * 0.36, fs * 1.05, line.color, { align: 'left', stroke: '#fff' });
    for (let i = 0; i < n - 1; i++) {
      const leg = TH.LEGS[line.first + i], x0 = xl + step * i, x1 = x0 + step, done = !!S.done[leg.n], isNext = leg.n === nxt;
      c.lineCap = 'round';
      if (done) {
        c.strokeStyle = '#fff'; c.lineWidth = fs * 0.95; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
        c.strokeStyle = line.color; c.lineWidth = fs * 0.6; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
        c.fillStyle = '#FFD23F'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round'; Art.star(c, (x0 + x1) / 2, y, fs * 0.62); c.stroke(); c.fill();
      } else {
        c.strokeStyle = isNext ? '#FF8A2A' : '#B9B2A4'; c.lineWidth = fs * 0.45; c.setLineDash([fs * 0.5, fs * 0.7]);
        c.lineDashOffset = isNext ? -t * fs * 1.5 : 0;
        c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]);
      }
      if (isNext) {
        c.save(); c.translate(x0 + step * (0.5 + Math.sin(t * 2) * 0.12), y - Math.abs(Math.sin(t * 6)) * fs * 0.08); c.scale(fs * 3.2, fs * 3.2); Art.loco(c, '#E8443A'); c.restore();
      }
      // bare det som vises i lista kan trykkes på
      const hy = Math.max(top, y - rowH * 0.45), hb = Math.min(top + listH, y + rowH * 0.45);
      if (hb - hy > rowH * 0.3) hits.push({ id: 'leg' + leg.n, x: x0, y: hy, w: step, h: hb - hy, scroll: true, tap: () => startLeg(leg.n) });
    }
    line.cities.forEach((city, i) => {
      const x = xl + step * i, reached = (i > 0 && S.done[line.first + i - 1]) || (i < n - 1 && S.done[line.first + i]);
      c.fillStyle = '#fff'; Art.circ(c, x, y, fs * 0.8); c.fill();
      c.fillStyle = reached ? line.color : '#C9C2B4'; Art.circ(c, x, y, fs * 0.52); c.fill();
      text(city, x, y + fs * 1.75, fs, INK, { weight: 800, stroke: 'rgba(255,255,255,.85)' });
    });
  });
  c.restore();
  // Piler som viser at det er flere baner over eller under
  const chev = (y, dir, show) => {
    if (!show) return;
    const r = clamp(H * 0.035, 12, 20), yy = y + Math.sin(t * 4) * r * 0.25 * dir;
    c.fillStyle = 'rgba(255,255,255,.9)'; Art.circ(c, W / 2, yy, r * 1.25); c.fill();
    c.strokeStyle = '#FF8A2A'; c.lineWidth = r * 0.34; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(W / 2 - r * 0.55, yy - dir * r * 0.25); c.lineTo(W / 2, yy + dir * r * 0.3); c.lineTo(W / 2 + r * 0.55, yy - dir * r * 0.25); c.stroke();
  };
  chev(top + clamp(H * 0.035, 12, 20) * 1.3, -1, menuScroll > 4);
  chev(top + listH - clamp(H * 0.035, 12, 20) * 1.3, 1, menuScroll < menuMax - 4);

  const ts = titleH * 0.62;
  text('Toghjelperen', W / 2 + ts * 0.9, safe.t + titleH * 0.55, ts, '#E8443A', { stroke: '#fff' });
  c.font = '900 ' + Math.round(ts) + 'px ' + FONT;
  const tw = c.measureText('Toghjelperen').width;
  c.save(); c.translate(W / 2 + ts * 0.9 - tw / 2 - ts * 1.1, safe.t + titleH * 0.55); c.scale(ts * 1.9, ts * 1.9);
  c.save(); c.translate(-0.56, 0); Art.wagon(c, '#2E86DE'); c.restore(); Art.loco(c, '#E8443A'); c.restore();
  roundBtn('mute', W - safe.r - 34, safe.t + 34, 24, '#FFFAF0', (x, y, r) => Art.soundIcon(c, x, y, r * 0.9, S.muted), () => {
    S.muted = !S.muted; A.setMuted(S.muted); save();
  });
  // Stor grønn knapp: neste strekning
  const pr = clamp(bottomH * 0.36, 26, 54), py = H - safe.b - bottomH * 0.5, pulse = 1 + Math.sin(t * 4) * 0.04;
  roundBtn('play', W / 2, py, pr * pulse, '#3FBF5F', (x, y, r) => Art.playIcon(c, x, y, r), () => startLeg(nextLeg()));
}

// =====================================================================
// En strekning
// =====================================================================
function startLeg(n) {
  const spec = TH.LEGS[n], lv = TH.makeLevel(spec);
  L = { n, spec, lv, cam: { x: 0, y: 0 }, ts: 60, s: 0.8, v: 0, state: 'build', t: 0, idle: 0, sel: null, drag: null, fly: null, pan: null,
    counts: {}, placed: 0, wrongs: 0, blockedAt: -2, tootT: 6, chugT: 0, arriveT: 0, pulse: null, didPan: false, askedPan: false, follow: false };
  for (const t of lv.path) if (t.missing) { L.counts[t.type] = (L.counts[t.type] || 0) + 1; t.wrong = 0; }
  L.cars = lv.roads.map((x, i) => ({ x, y: -1 - i * 2.7, col: ['#FFD23F', '#2E86DE', '#FF8A2A'][i % 3] }));
  // tegnerekkefølge for det som står oppreist: bakerst først
  L.items = lv.decor.map((d) => ({ y: d.y + 0.5, d }))
    .concat(lv.mountains.map((m) => ({ y: m.y + 0.9, m })), lv.stations.map((st) => ({ y: st.y - 0.01, st })))
    .sort((a, b) => a.y - b.y);
  scene = 'play'; parts = []; smoke = [];
  document.body.classList.remove('title');
  layout();
  const st = lv.path[0];
  L.cam.x = st.x + 0.5 - (L.PW / L.ts) / 2; L.cam.y = st.y + 0.5 - (H / L.ts) / 2; clampCam();
  A.stopVoice();
  if (!S.told.hello) { A.say(['hello', 'go_' + n, 'how']); S.told.hello = 1; save(); }
  else A.say('go_' + n);
  if (!spec.ghost && !S.told.guess) { A.sayAfter('guess'); S.told.guess = 1; save(); }
  if (spec.pairs && !S.told.pairs) { A.sayAfter('pairs'); S.told.pairs = 1; save(); }
}
function layout() {
  const lv = L.lv;
  L.TW = clamp(H * 0.25, 84, 132);
  // Bitene ligger et stykke inn fra høyre kant. Et drag som starter helt ute ved kanten er
  // «tilbake» på telefonen (Android) eller «fram/tilbake» (iPhone), og da hopper barnet ut av spillet.
  L.PW = W - L.TW - Math.max(safe.r, EDGE);
  const fit = Math.min(L.PW / (lv.w + 0.7), H / (lv.h + 0.7));
  const minTile = clamp(Math.min(W, H) / 6.5, 54, 92);
  L.ts = Math.min(140, L.spec.fit ? fit : Math.max(fit, minTile));
  const n = lv.types.length, availH = H - safe.t - safe.b - 12;
  const bs = Math.min(L.TW - 20, availH / n - 10), x = L.PW + (L.TW - bs) / 2, y0 = safe.t + 6 + (availH - n * (bs + 10) + 10) / 2;
  L.btns = lv.types.map((type, i) => ({ type, x, y: y0 + i * (bs + 10), w: bs, h: bs }));
}
const EDGE = 44;   // så bred er stripa langs høyre kant der ingenting kan dras
const M = 0.35;   // litt luft rundt kartet
function clampCam() {
  const lv = L.lv, vw = L.PW / L.ts, vh = H / L.ts;
  L.panX = vw < lv.w + 2 * M - 0.02; L.panY = vh < lv.h + 2 * M - 0.02;
  L.cam.x = L.panX ? clamp(L.cam.x, -M, lv.w + M - vw) : (lv.w - vw) / 2;
  L.cam.y = L.panY ? clamp(L.cam.y, -M, lv.h + M - vh) : (lv.h - vh) / 2;
}
const sx = (wx) => (wx - L.cam.x) * L.ts, sy = (wy) => (wy - L.cam.y) * L.ts;
const firstGap = () => L.lv.path.findIndex((t) => t.missing && !t.locked);
const fits = (t) => (t.kind === 'straight' ? t.cur % 2 === t.rot : t.cur === t.rot);

function place(t) {
  t.placed = true; t.pop = 1; L.placed++; L.counts[t.type]--; L.idle = 0;
  if (!L.counts[L.sel]) L.sel = null;
  A.sfx.place();
  if (L.spec.rotate && (t.type === 'straight' || t.type === 'curve')) {
    t.cur = (t.rot + 1 + (t.kind === 'curve' ? Math.floor(Math.random() * 3) : 0)) % 4;
    if (!S.told.rotate) { A.say('rotate'); S.told.rotate = 1; save(); }
  } else lock(t);
}
function lock(t) {
  t.locked = true; t.flash = 1; L.idle = 0;
  A.sfx.magnet(); A.sfx.sparkle();
  confetti(sx(t.x + 0.5), sy(t.y + 0.5), 10);
  if (firstGap() < 0) { L.state = 'run'; L.follow = true; A.say('all_done'); A.sfx.whistle(); }
}
function tryPlace(t, type) {
  if (t.type === type) { place(t); return true; }
  t.shake = 1; t.wrong++; L.wrongs++;
  A.sfx.nope();
  if (L.spec.ghost && t.wrong >= 2) { A.say('need_' + t.type); L.pulse = { type: t.type, t: 2.5 }; }
  else if (L.wrongs % 2 === 1) A.say('wrong');
  return false;
}
function drop(d) {
  if (d.x >= L.PW) return;
  const wx = d.x / L.ts + L.cam.x, wy = (d.y - L.ts * 0.5) / L.ts + L.cam.y;
  let best = null, bd = 0.95;
  for (const t of L.lv.path) {
    if (!t.missing || t.placed) continue;
    const dist = Math.hypot(t.x + 0.5 - wx, t.y + 0.5 - wy);
    if (dist < bd) { bd = dist; best = t; }
  }
  if (best && tryPlace(best, d.type)) return;
  const b = L.btns.find((q) => q.type === d.type);
  L.fly = { type: d.type, x0: d.x, y0: d.y - L.ts * 0.5, x1: b.x + b.w / 2, y1: b.y + b.h / 2, k: 0 };
}
function tapMap(x, y) {
  const wx = x / L.ts + L.cam.x, wy = y / L.ts + L.cam.y;
  const head = TH.posAt(L.lv, L.s - 0.3);
  if (Math.hypot(head.x - wx, head.y - wy) < 0.5) { A.sfx.whistle(); puff(head, 4); return; }
  const i = L.lv.onPath[Math.floor(wx) + ',' + Math.floor(wy)], t = i == null ? null : L.lv.path[i];
  if (!t || !t.missing || t.locked) { if (L.sel) { L.sel = null; A.sfx.tap(); } return; }
  L.idle = 0;
  if (t.placed) {            // ligger feil vei: snu
    t.cur = (t.cur + 1) % 4; t.spin = 1; A.sfx.rotate();
    if (fits(t)) { lock(t); S.told.turned = (S.told.turned || 0) + 1; save(); }
  } else if (L.sel) tryPlace(t, L.sel);
  else if (L.spec.ghost) { A.say('need_' + t.type); L.pulse = { type: t.type, t: 2.5 }; }
  else A.say('guess');
}
function puff(p, n) {
  for (let i = 0; i < n; i++) smoke.push({ x: p.x + rnd(-0.05, 0.05), y: p.y + rnd(-0.05, 0.05), vx: rnd(-0.15, 0.15), vy: rnd(-0.5, -0.25), r: rnd(0.07, 0.12), age: 0, life: rnd(0.9, 1.5) });
}

function updatePlay(dt) {
  const lv = L.lv;
  L.t += dt; L.idle += dt;
  layout();
  // Toget kjører så langt sporet er helt, og venter foran det første hullet.
  const k = firstGap();
  const target = k < 0 ? lv.total - 0.22 : lv.path[k].s - 0.1;
  const dist = target - L.s;
  const vmax = 2.4;
  L.v = dist > 0.002 ? Math.min(L.v + 3 * dt, vmax, Math.sqrt(2 * 2.2 * dist) + 0.05) : 0;
  L.s = Math.min(target, L.s + L.v * dt);
  const stack = TH.posAt(lv, L.s - 0.09);
  const hidden = lv.terr[Math.floor(stack.y)] && lv.terr[Math.floor(stack.y)][Math.floor(stack.x)] === 'rock';
  if (L.v > 0.05) {
    L.chugT -= dt * (0.6 + L.v);
    if (L.chugT <= 0) { L.chugT = 0.75; A.sfx.chug(hidden ? 0.4 : 1); if (!hidden) puff(stack, 2); }
    L.blockedAt = -2;
  } else if (L.state === 'build' && k >= 0 && L.blockedAt !== k) {
    // Toget har stoppet foran et hull
    L.blockedAt = k; L.tootT = 9; L.idle = Math.min(L.idle, 4);
    const t = lv.path[k];
    if (!t.placed && L.spec.ghost && (L.spec.line === 0 || !S.told['need_' + t.type]) && !(L.n === 0 && L.placed === 0)) {
      A.sayAfter('need_' + t.type); S.told['need_' + t.type] = 1;
    }
    if ((L.panX || L.panY) && !S.told.pan) { A.sayAfter('pan'); S.told.pan = 1; save(); L.askedPan = true; }
  } else if (L.state === 'build') {
    L.tootT -= dt;
    if (L.tootT <= 0) {
      L.tootT = 20; A.sfx.whistle(); puff(stack, 3);
      const t = lv.path[k], X = sx(t.x + 0.5), Y = sy(t.y + 0.5);
      if ((X < 0 || X > L.PW || Y < 0 || Y > H) && !A.speaking()) A.say('find');
    }
  }
  if (L.state === 'run' && dist <= 0.002) arrive();
  if (L.state === 'arrived') L.arriveT += dt;

  // Bommer og biler
  const tail = L.s - 2.1;
  for (const t of lv.path) {
    if (t.type !== 'cross') continue;
    const want = (!t.missing || t.locked) && L.v > 0.05 && L.s > t.s - 2.6 && tail < t.s + 1.2 ? 1 : 0;
    if (want && !t.closedWant) A.sfx.bell();
    t.closedWant = want; t.closed = clamp((t.closed || 0) + (want ? dt * 3 : -dt * 2), 0, 1);
  }
  for (const car of L.cars) {
    const stop = lv.path.some((t) => t.type === 'cross' && t.x === car.x && t.closed > 0.05 && car.y > t.y - 0.5 && car.y < t.y + 0.05);
    if (!stop) car.y += dt * 1.1;
    if (car.y > lv.h + 1.5) car.y = -1.5;
  }
  for (const p of smoke) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; }
  smoke = smoke.filter((p) => p.age < p.life);

  // Kameraet: barnet flytter det selv. Bare når sporet er helt, følger det toget til byen.
  if (L.follow && !L.pan) {
    const h = TH.posAt(lv, L.s - 0.5);
    const kx = 1 - Math.pow(0.02, dt);
    L.cam.x = lerp(L.cam.x, h.x - (L.PW / L.ts) / 2, kx); L.cam.y = lerp(L.cam.y, h.y - (H / L.ts) / 2, kx);
  }
  // Holder barnet en bit helt ute ved kanten, flytter kartet seg den veien.
  const d = L.drag;
  if (d && d.moved) {
    if (d.x < L.PW - 80) d.entered = true;
    if (d.entered) {
      const e = 56, sp = 5 * dt, py = d.y - L.ts * 0.5;
      if (d.x < e) L.cam.x -= sp; else if (d.x > L.PW - e && d.x < L.PW) L.cam.x += sp;
      if (py < e) L.cam.y -= sp; else if (d.y > H - e * 0.6) L.cam.y += sp;
    }
  }
  clampCam();
  if (L.fly) { L.fly.k += dt * 3.5; if (L.fly.k >= 1) L.fly = null; }
  if (L.pulse) { L.pulse.t -= dt; if (L.pulse.t <= 0) L.pulse = null; }
  for (const t of lv.path) {
    if (t.pop) t.pop = Math.max(0, t.pop - dt * 4);
    if (t.spin) t.spin = Math.max(0, t.spin - dt * 6);
    if (t.shake) t.shake = Math.max(0, t.shake - dt * 2.5);
    if (t.flash) t.flash = Math.max(0, t.flash - dt * 1.5);
  }
}
function arrive() {
  L.state = 'arrived'; L.arriveT = 0;
  S.done[L.n] = true; save();
  A.sfx.whistle(); A.sfx.fanfare();
  A.say('at_' + L.n);
  if (L.spec.lastOfLine) A.sayAfter('line_' + TH.LINES[L.spec.line].id);
  confetti(L.PW / 2, H * 0.45, L.spec.lastOfLine ? 110 : 60);
}

function drawPlay(t, dt) {
  const lv = L.lv, ts = L.ts, th = L.spec.theme, snowy = !!Art.THEMES[th].snow;
  const x0 = L.cam.x - 0.5, y0 = L.cam.y - 0.5, x1 = L.cam.x + W / ts + 0.5, y1 = L.cam.y + H / ts + 0.5;
  const vis = (x, y, pad) => x > x0 - pad && x < x1 + pad - 0.5 && y > y0 - pad && y < y1 + pad - 0.5;
  const k = firstGap();
  c.save();
  c.scale(ts, ts); c.translate(-L.cam.x, -L.cam.y);
  Art.ground(c, th, x0, y0, x1, y1);
  for (const x of lv.rivers) Art.river(c, x, y0, y1, t);
  for (const x of lv.roads) Art.road(c, x, y0, y1);
  for (const car of L.cars) { c.save(); c.translate(car.x + 0.36, car.y + 0.5); Art.car(c, car.col); c.restore(); }
  // Sporet fortsetter ut av kartet bak begge byene
  const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];
  for (const [tile, dir] of [[lv.path[0], lv.path[0].a], [lv.path[lv.path.length - 1], lv.path[lv.path.length - 1].b]]) {
    for (let i = 1; i <= 8; i++) {
      c.save(); c.translate(tile.x + 0.5 + DXs[dir] * i, tile.y + 0.5 + DYs[dir] * i); Art.piece(c, 'straight', dir % 2); c.restore();
    }
  }
  for (const st of lv.stations) Art.platform(c, st.x, st.y);
  // Skinnene, og hullene der noe mangler
  let hot = null;
  if (L.drag && L.drag.moved && L.drag.x < L.PW) {
    const wx = L.drag.x / ts + L.cam.x, wy = (L.drag.y - ts * 0.5) / ts + L.cam.y; let bd = 0.95;
    for (const q of lv.path) { if (!q.missing || q.placed) continue; const dd = Math.hypot(q.x + 0.5 - wx, q.y + 0.5 - wy); if (dd < bd) { bd = dd; hot = q; } }
  }
  const later = [];
  for (const q of lv.path) {
    if (!vis(q.x, q.y, 1)) continue;
    c.save(); c.translate(q.x + 0.5, q.y + 0.5);
    if (!q.missing || q.locked) {
      if (q.pop) { const s = 1 + q.pop * 0.18; c.scale(s, s); }
      Art.piece(c, q.type === 'tunnel' ? 'straight' : q.type, q.type === 'station' || q.type === 'straight' || q.type === 'curve' ? q.rot : 0, { closed: q.closed || 0 });
      if (q.flash) { c.fillStyle = 'rgba(255,255,255,' + q.flash * 0.6 + ')'; Art.rr(c, -0.5, -0.5, 1, 1, 0.12); c.fill(); }
    } else if (q.type !== 'tunnel') later.push(q);
    c.restore();
  }
  for (const q of later) drawOpen(q, t, hot === q);
  // Toget
  const cars = [[L.s - 1.46, '#FFD23F'], [L.s - 0.9, '#2E86DE'], [L.s - 0.3, null]];
  for (const [s, col] of cars) {
    const p = TH.posAt(lv, s), p2 = TH.posAt(lv, s + 0.12), p1 = TH.posAt(lv, s - 0.12);
    c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p2.y - p1.y, p2.x - p1.x));
    c.scale(1.12, 1.12);
    if (col) Art.wagon(c, col); else Art.loco(c, '#E8443A', t);
    c.restore();
  }
  // Det som står oppreist: trær, hus, stasjoner og fjell (med tunnelene)
  for (const it of L.items) {
    if (it.d) { if (vis(it.d.x, it.d.y, 1.2)) Art.decor(c, it.d, th, t); }
    else if (it.st) Art.station(c, it.st.x, it.st.y, snowy);
    else {
      const m = it.m;
      Art.mountain(c, m, snowy);
      for (const q of lv.path) {
        if (q.type !== 'tunnel' || q.y !== m.y || q.x < m.x0 || q.x > m.x1) continue;
        if (!q.missing || q.locked) {
          c.save(); c.translate(q.x + 0.5, q.y + 0.5); if (q.pop) { const s = 1 + q.pop * 0.18; c.scale(s, s); }
          Art.piece(c, 'tunnel', 0);
          if (q.flash) { c.fillStyle = 'rgba(255,255,255,' + q.flash * 0.6 + ')'; Art.rr(c, -0.5, -0.5, 1, 1, 0.12); c.fill(); }
          c.restore();
        } else { c.save(); c.translate(q.x + 0.5, q.y + 0.5); Art.cave(c); c.restore(); drawOpen(q, t, hot === q); }
      }
    }
  }
  for (const p of smoke) {
    const kk = p.age / p.life;
    c.globalAlpha = 0.8 * (1 - kk); c.fillStyle = '#fff'; Art.circ(c, p.x, p.y, p.r * (1 + kk * 1.8)); c.fill();
  }
  c.globalAlpha = 1;
  // Tankeboble: toget viser hva det venter på
  if (L.state === 'build' && k >= 0 && L.v < 0.05 && L.spec.ghost && !lv.path[k].placed) {
    const p = TH.posAt(lv, L.s - 0.3), bob = Math.sin(t * 3) * 0.03;
    const by = p.y - 0.78 + bob < L.cam.y + 0.45 ? p.y + 0.78 + bob : p.y - 0.78 + bob;
    c.fillStyle = 'rgba(0,0,0,.15)'; Art.rr(c, p.x - 0.33, by - 0.3, 0.7, 0.66, 0.16); c.fill();
    c.fillStyle = '#fff'; Art.rr(c, p.x - 0.35, by - 0.34, 0.7, 0.66, 0.16); c.fill();
    Art.circ(c, p.x - 0.08, lerp(by, p.y, 0.56), 0.07); c.fill(); Art.circ(c, p.x - 0.03, lerp(by, p.y, 0.74), 0.04); c.fill();
    c.save(); c.translate(p.x, by - 0.01); c.scale(0.5, 0.5); iconPiece(lv.path[k].type); c.restore();
  }
  c.restore();

  // Bynavn
  const fs = clamp(ts * 0.19, 11, 22);
  for (const st of lv.stations) {
    const X = sx(st.x + 0.5), Y = sy(st.y - 0.56);
    c.font = '900 ' + Math.round(fs) + 'px ' + FONT;
    const w = c.measureText(st.name).width + fs * 1.1;
    c.fillStyle = INK; Art.rr(c, X - w / 2 - 2, Y - fs * 0.8 - 2, w + 4, fs * 1.6 + 4, fs * 0.5); c.fill();
    c.fillStyle = '#fff'; Art.rr(c, X - w / 2, Y - fs * 0.8, w, fs * 1.6, fs * 0.4); c.fill();
    text(st.name, X, Y + 1, fs, INK);
  }
  drawHud(t, k);
  drawParts(dt);
}
function iconPiece(type) {
  if (type === 'curve') c.translate(-0.14, -0.14);
  Art.piece(c, type, 0, { icon: true, closed: 1 });
}
// En bit som mangler (hull), eller en bit som er lagt ned men ligger feil vei
function drawOpen(q, t, hot) {
  c.save(); c.translate(q.x + 0.5 + (q.shake ? Math.sin(q.shake * 30) * 0.06 * q.shake : 0), q.y + 0.5);
  if (!q.placed) Art.hole(c, t, q.type, q.type === 'straight' || q.type === 'curve' ? q.rot : 0, L.spec.ghost, hot);
  else {
    c.fillStyle = 'rgba(255,240,150,.55)'; Art.rr(c, -0.47, -0.47, 0.94, 0.94, 0.14); c.fill();
    c.save(); c.rotate((q.cur - (q.spin || 0)) * Math.PI / 2 + Math.sin(t * 5) * 0.05);
    const s = 0.92 + (q.pop || 0) * 0.2; c.scale(s, s);
    Art.piece(c, q.type, 0); c.restore();
    c.save(); c.rotate(t * 1.5); Art.turnIcon(c, 0.17 + Math.sin(t * 5) * 0.012); c.restore();
  }
  c.restore();
}
function drawHud(t, k) {
  const lv = L.lv, ts = L.ts;
  // Pil mot toget når hullet det venter på er utenfor skjermen
  if (L.state === 'build' && k >= 0) {
    const q = lv.path[k], X = sx(q.x + 0.5), Y = sy(q.y + 0.5);
    if (X < -4 || X > L.PW + 4 || Y < -4 || Y > H + 4) {
      const r = clamp(H * 0.07, 24, 40), ax = clamp(X, r + 10 + safe.l, L.PW - r - 10), ay = clamp(Y, r + 10 + safe.t, H - r - 10 - safe.b);
      const ang = Math.atan2(Y - ay, X - ax), p = Math.sin(t * 5) * r * 0.18;
      c.save(); c.translate(ax + Math.cos(ang) * p, ay + Math.sin(ang) * p);
      c.fillStyle = 'rgba(0,0,0,.2)'; Art.circ(c, 0, r * 0.1, r); c.fill();
      c.fillStyle = '#FF8A2A'; Art.circ(c, 0, 0, r); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = r * 0.12; Art.circ(c, 0, 0, r * 0.92); c.stroke();
      c.rotate(ang); c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(r * 0.6, 0); c.lineTo(-r * 0.05, -r * 0.5); c.lineTo(-r * 0.05, -r * 0.2); c.lineTo(-r * 0.55, -r * 0.2);
      c.lineTo(-r * 0.55, r * 0.2); c.lineTo(-r * 0.05, r * 0.2); c.lineTo(-r * 0.05, r * 0.5); c.closePath(); c.fill();
      c.restore();
    }
  }
  // Hylla med biter
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(L.PW - 5, 0, 5, H);
  c.fillStyle = '#F7E6C4'; c.fillRect(L.PW, 0, W - L.PW, H);
  c.fillStyle = '#E9D2A4'; c.fillRect(L.PW, 0, 4, H);
  // kanten av hylla: her skal ingen finger trenge å være
  c.fillStyle = '#E9D2A4'; c.fillRect(L.PW + L.TW, 0, W - L.PW - L.TW, H);
  c.fillStyle = '#D9BE8A'; c.fillRect(L.PW + L.TW, 0, 3, H);
  for (const b of L.btns) {
    const n = L.counts[b.type], sel = L.sel === b.type, held = L.drag && L.drag.type === b.type;
    const pul = L.pulse && L.pulse.type === b.type ? 1 + Math.abs(Math.sin(L.pulse.t * 6)) * 0.08 : 1;
    c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.scale(pul, pul);
    c.fillStyle = 'rgba(0,0,0,.18)'; Art.rr(c, -b.w / 2, -b.h / 2 + b.h * 0.06, b.w, b.h, b.w * 0.2); c.fill();
    c.fillStyle = sel ? '#FFE9A8' : '#FFFAF0'; Art.rr(c, -b.w / 2, -b.h / 2, b.w, b.h, b.w * 0.2); c.fill();
    if (sel || pul > 1) { c.strokeStyle = '#FF8A2A'; c.lineWidth = Math.max(3, b.w * 0.06); Art.rr(c, -b.w / 2 + 2, -b.h / 2 + 2, b.w - 4, b.h - 4, b.w * 0.18); c.stroke(); }
    c.save(); c.globalAlpha = n ? (held && L.drag.moved ? 0.35 : 1) : 0.25; c.scale(b.w * 0.74, b.w * 0.74); iconPiece(b.type); c.restore();
    if (n) {
      const r = b.w * 0.17;
      c.fillStyle = '#E8443A'; Art.circ(c, b.w / 2 - r * 0.7, -b.h / 2 + r * 0.7, r); c.fill();
      text(String(n), b.w / 2 - r * 0.7, -b.h / 2 + r * 0.75, r * 1.35, '#fff');
    } else Art.check(c, 0, 0, b.w * 0.22);
    c.restore();
  }
  // Kartknappen
  if (L.state !== 'arrived') {
    roundBtn('home', safe.l + 34, H - safe.b - 36, 24, '#FFFAF0', (x, y, r) => Art.mapIcon(c, x, y, r), goMenu);
  }
  // Biten som flyr tilbake til hylla, og biten barnet holder
  if (L.fly) {
    const f = L.fly, e = 1 - Math.pow(1 - f.k, 3);
    c.save(); c.translate(lerp(f.x0, f.x1, e), lerp(f.y0, f.y1, e)); c.scale(ts * (1 - e * 0.3), ts * (1 - e * 0.3)); c.globalAlpha = 1 - e * 0.5; iconPiece(f.type); c.restore();
  }
  const d = L.drag;
  if (d && d.moved) {
    c.save(); c.translate(d.x, d.y - ts * 0.5);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, ts * 0.42, ts * 0.42, ts * 0.12, 0, 0, TAU); c.fill();
    c.scale(ts * 1.08, ts * 1.08); c.rotate(Math.sin(t * 9) * 0.03); iconPiece(d.type); c.restore();
  }
  drawHints(t, k);
  if (L.state === 'arrived') drawArrived(t);
}
// Hjelp som vises med en hånd: dra en bit til hullet, trykk for å snu, eller dra i kartet
function drawHints(t, k) {
  if (L.state !== 'build' || L.drag || L.pan || k < 0 || L.v > 0.05) return;
  const lv = L.lv, q = lv.path[k], X = sx(q.x + 0.5), Y = sy(q.y + 0.5), hs = clamp(H * 0.11, 38, 70);
  const onScreen = X > 0 && X < L.PW && Y > 0 && Y < H;
  if (!onScreen) {
    if (!L.askedPan || L.didPan) return;
    // dra i kartet: hånda stryker over skjermen
    const p = (t % 2.2) / 2.2, e = clamp((p - 0.15) / 0.6, 0, 1), dir = X > L.PW ? -1 : X < 0 ? 1 : 0, dirY = dir ? 0 : (Y > H ? -1 : 1);
    const hx = L.PW / 2 - dir * L.PW * 0.2 + dir * e * L.PW * 0.4, hy = H * 0.55 - dirY * H * 0.2 + dirY * e * H * 0.4;
    c.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : Math.min(1, p / 0.1);
    Art.hand(c, hx, hy, hs, p > 0.1 && p < 0.8); c.globalAlpha = 1;
    return;
  }
  const first = L.n === 0 && L.placed === 0;
  if (q.placed) {
    if (L.idle < 6 && (S.told.turned || 0) >= 3) return;
    Art.hand(c, X + L.ts * 0.12, Y + L.ts * 0.1 + Math.abs(Math.sin(t * 4)) * hs * 0.18, hs, Math.sin(t * 4) > 0.6);
    return;
  }
  if (!L.spec.ghost || (!first && L.idle < 9)) return;
  const b = L.btns.find((bb) => bb.type === q.type); if (!b) return;
  const p = ((L.idle + 0.3) % 2.6) / 2.6, e = clamp((p - 0.15) / 0.55, 0, 1), ee = e * e * (3 - 2 * e);
  const hx = lerp(b.x + b.w / 2, X, ee), hy = lerp(b.y + b.h / 2, Y, ee);
  c.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : Math.min(1, p / 0.1);
  if (e > 0) { c.save(); c.globalAlpha *= 0.7; c.translate(hx, hy); c.scale(L.ts * 0.8, L.ts * 0.8); iconPiece(q.type); c.restore(); }
  Art.hand(c, hx + hs * 0.05, hy + hs * 0.05, hs, p > 0.1 && p < 0.8); c.globalAlpha = 1;
}
function drawArrived(t) {
  const a = clamp(L.arriveT / 0.4, 0, 1), cx = L.PW / 2;
  const fs = clamp(H * 0.1, 30, 64), s = 0.6 + 0.4 * (1 - Math.pow(1 - a, 3)) + Math.sin(t * 3) * 0.015;
  c.save(); c.translate(cx, safe.t + H * 0.2); c.scale(s, s);
  text('Framme i ' + L.spec.to + '!', 0, 0, fs, '#fff', { stroke: '#E8443A' });
  c.restore();
  for (let i = 0; i < 3; i++) {
    const k = clamp((L.arriveT - 0.3 - i * 0.2) / 0.3, 0, 1); if (!k) continue;
    c.fillStyle = '#FFD23F'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineJoin = 'round';
    Art.star(c, cx + (i - 1) * fs * 1.2, safe.t + H * 0.2 + fs * 1.25 - (i === 1 ? fs * 0.15 : 0), fs * 0.5 * (1 + (1 - k) * 0.8)); c.stroke(); c.fill();
  }
  if (L.arriveT < 1.3) return;
  const r = clamp(H * 0.12, 34, 60), y = H - safe.b - r * 1.6, last = L.n === TH.LEGS.length - 1;
  if (!last) roundBtn('next', cx + r * 0.9, y, r * (1 + Math.sin(t * 4) * 0.04), '#3FBF5F', (x, yy, rr) => Art.playIcon(c, x, yy, rr), () => startLeg(L.n + 1));
  roundBtn('map', last ? cx : cx - r * 1.3, y + (last ? 0 : r * 0.15), last ? r : r * 0.7, '#FFFAF0', (x, yy, rr) => Art.mapIcon(c, x, yy, rr), goMenu);
}

// =====================================================================
// Trykk og dra
// =====================================================================
let ptr = null;
const hitAt = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
cv.addEventListener('pointerdown', (e) => {
  A.init();
  if (ptr) return;                         // bare én finger om gangen
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ }
  const x = e.clientX, y = e.clientY, h = hitAt(x, y);
  ptr = { id: e.pointerId, sx: x, sy: y, hit: h, ms: menuScroll };
  if (h) { pressId = h.id; if (!h.scroll) A.sfx.tap(); return; }
  if (scene !== 'play' || L.state === 'arrived') return;
  const b = L.btns.find((q) => x >= q.x - 8 && x <= q.x + q.w + 8 && y >= q.y - 5 && y <= q.y + q.h + 5);
  if (b && L.counts[b.type]) { L.drag = { type: b.type, x, y, moved: false }; L.fly = null; A.sfx.pop(); }
  else if (x < L.PW) L.pan = { cx: L.cam.x, cy: L.cam.y, moved: false };
});
// Si fra til nettleseren at spillet tar seg av alle trykk på lerretet selv. På iPhone/iPad stopper det
// sveip fra skjermkanten (fram og tilbake i historikken) når fingeren starter på lerretet.
cv.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
cv.addEventListener('touchend', () => A.init());   // eldre iOS: lyd må startes når fingeren slipper
cv.addEventListener('pointermove', (e) => {
  if (!ptr || ptr.id !== e.pointerId) return;
  const x = e.clientX, y = e.clientY, far = Math.hypot(x - ptr.sx, y - ptr.sy) > 10;
  if (scene === 'menu') {      // dra lista over banene opp og ned
    if (far && (!ptr.hit || ptr.hit.scroll)) { ptr.scrolling = true; pressId = null; }
    if (ptr.scrolling) menuScroll = clamp(ptr.ms - (y - ptr.sy), 0, menuMax);
    return;
  }
  if (!L) return;
  if (L.drag) { L.drag.x = x; L.drag.y = y; if (far) L.drag.moved = true; }
  else if (L.pan) {
    if (far) L.pan.moved = true;
    if (L.pan.moved) {
      L.follow = false;
      L.cam.x = L.pan.cx - (x - ptr.sx) / L.ts; L.cam.y = L.pan.cy - (y - ptr.sy) / L.ts;
      const bx = L.cam.x, by = L.cam.y; clampCam();
      if ((L.panX || L.panY) && Math.hypot(x - ptr.sx, y - ptr.sy) > 40 && (bx === L.cam.x || by === L.cam.y)) L.didPan = true;
    }
  }
});
function release(e, cancel) {
  if (!ptr || ptr.id !== e.pointerId) return;
  const p = ptr, x = e.clientX, y = e.clientY; ptr = null; pressId = null;
  if (p.scrolling) return;
  if (p.hit) { if (!cancel && Math.hypot(x - p.sx, y - p.sy) < 40) { if (p.hit.scroll) A.sfx.tap(); p.hit.tap(); } return; }
  if (!L) return;
  const d = L.drag, pan = L.pan; L.drag = null; L.pan = null;
  if (d) {
    if (cancel) return;
    if (!d.moved) { L.sel = L.sel === d.type ? null : d.type; return; }   // bare et trykk: velg biten
    drop(d);
  } else if (pan && !pan.moved && !cancel) tapMap(x, y);
  else if (pan && L.state === 'run') L.follow = true;
}
cv.addEventListener('pointerup', (e) => release(e, false));
cv.addEventListener('pointercancel', (e) => release(e, true));
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('wheel', (e) => { if (scene === 'menu') menuScroll = clamp(menuScroll + e.deltaY, 0, menuMax); }, { passive: true });

// ---------- Hovedløkka ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * TH.timeScale; last = now; T += dt;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  hits = [];
  if (scene === 'play') { updatePlay(dt); drawPlay(T, dt); } else { drawMenu(T); drawParts(dt); }
  if (H > W * 1.15 && W < 700) drawTurnPhone(T);
  requestAnimationFrame(frame);
}
// Telefon på høykant: be om å snu skjermen
function drawTurnPhone(t) {
  hits = [];
  c.fillStyle = 'rgba(43,33,64,.92)'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H * 0.42); c.rotate(-Math.PI / 2 * clamp(Math.sin(t * 1.6) * 0.8 + 0.5, 0, 1));
  c.fillStyle = '#fff'; Art.rr(c, -34, -62, 68, 124, 12); c.fill();
  c.fillStyle = '#7CC8F2'; Art.rr(c, -27, -50, 54, 100, 5); c.fill();
  c.restore();
  text('Snu skjermen', W / 2, H * 0.68, 28, '#fff');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

TH.game = { get menuScroll() { return menuScroll; }, get L() { return L; }, get S() { return S; }, get scene() { return scene; }, startLeg, goMenu, sx, sy };
requestAnimationFrame((n) => { last = n; frame(n); });
})();
