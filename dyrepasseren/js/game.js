'use strict';
/* Dyrepasseren – spillets logikk: forside, dyreparken og stell av hvert dyr. */
(function () {
const { drawAnimal, drawHabitat, emoji, ell, wearIcon } = DP.art;
const A = DP.audio;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const BYID = {}; for (const a of DP.ANIMALS) BYID[a.id] = a;
const NEED_IDS = DP.NEEDS.map((n) => n.id);

// ---------- Lagring ----------
const KEY = 'dyrepasseren_v1';
function freshState() {
  const st = { stars: 0, seenStars: 0, sound: true, last: Date.now(), animals: {} };
  DP.ANIMALS.forEach((a, i) => {
    const needs = {};
    NEED_IDS.forEach((n, j) => { needs[n] = 0.15 + ((i * 3 + j * 5) % 7) * 0.08; });
    st.animals[a.id] = { needs, celebrated: false, hold: 0, wear: {} };
  });
  return st;
}
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.animals && DP.ANIMALS.every((a) => s.animals[a.id])) return s;
  } catch (e) { /* ingen lagring */ }
  return freshState();
}
const S = loadState();
let dirtySave = false;
function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* privat modus */ } dirtySave = false; }

// Behovene synker sakte over tid (også mens spillet er lukket, maks 3 timer).
function decay(sec, skipId) {
  const now = Date.now();
  for (const a of DP.ANIMALS) {
    if (a.id === skipId) continue;
    const st = S.animals[a.id];
    if (now < st.hold) continue;
    for (const n of DP.NEEDS) {
      // et behov som nettopp er fylt helt opp, holder seg fullt en stund, så haken ikke forsvinner
      // med en gang barnet går til et annet dyr
      if (st.fullUntil && now < st.fullUntil[n.id]) continue;
      st.needs[n.id] = Math.max(0, st.needs[n.id] - sec / (n.min * 60));
    }
    if (st.celebrated && NEED_IDS.some((n) => st.needs[n] < 0.9)) st.celebrated = false;
  }
}
decay(Math.min(3 * 3600, Math.max(0, (Date.now() - (S.last || Date.now())) / 1000)));
A.setMuted(!S.sound);

function wishOf(id) {
  const st = S.animals[id];
  // Før stjernen er tjent ønsker dyret seg alt som ikke er helt fullt, så barnet ser hva som mangler.
  let best = null, v = st.celebrated ? 0.85 : 0.99;
  for (const n of NEED_IDS) if (st.needs[n] < v) { v = st.needs[n]; best = n; }
  return best;
}
// Et behov er ferdig når det er fullt (eller nesten, rett etter at stjernen er gitt).
function needDone(id, n) { const st = S.animals[id]; return st.needs[n] >= 0.99 || (st.celebrated && st.needs[n] >= 0.9); }
// Hvor nær stjernen dyret er: 0–1 i fjerdedeler (ett behov = én fjerdedel).
function starProgress(id) { return S.animals[id].celebrated ? 1 : NEED_IDS.filter((n) => needDone(id, n)).length / NEED_IDS.length; }
function allHappy(id) { const st = S.animals[id]; return NEED_IDS.every((n) => st.needs[n] >= 0.99); }
function itemUnlocked(it) { return S.stars >= it.stars; }

// ---------- Lerret ----------
const cv = document.getElementById('game');
const c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
const probe = document.getElementById('safe');
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const cs = getComputedStyle(probe);
  safe.top = parseFloat(cs.paddingTop) || 0; safe.right = parseFloat(cs.paddingRight) || 0;
  safe.bottom = parseFloat(cs.paddingBottom) || 0; safe.left = parseFloat(cs.paddingLeft) || 0;
}
window.addEventListener('resize', resize);
resize();

// ---------- Partikler ----------
let parts = [];
function addPart(p) { parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 20, rot: 0, vr: 0 }, p)); }
function burst(type, x, y, n, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(opt.min || 60, opt.max || 240);
    addPart({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 0), g: opt.g != null ? opt.g : 300,
      life: rnd(0.7, 1.3) * (opt.life || 1), size: rnd(0.7, 1.2) * (opt.size || 18), rot: rnd(0, TAU), vr: rnd(-6, 6),
      col: opt.cols ? opt.cols[i % opt.cols.length] : opt.col, ch: opt.ch });
  }
}
function heartPath(x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.4, y - s * 0.95, x, y - s * 0.42);
  c.bezierCurveTo(x + s * 0.4, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
}
function starPath(x, y, r, pts) {
  pts = pts || 5; c.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
function updateParts(dt) {
  for (const p of parts) {
    p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.type === 'z' || p.type === 'heart') p.x += Math.sin(p.age * 3 + p.size) * 20 * dt;
    if (p.type === 'fly' && p.age >= p.life && p.onEnd) { p.onEnd(); p.onEnd = null; }
  }
  parts = parts.filter((p) => p.age < p.life);
}
function drawParts() {
  for (const p of parts) {
    const k = p.age / p.life, a = k > 0.7 ? (1 - k) / 0.3 : 1;
    c.save(); c.globalAlpha = clamp(a, 0, 1);
    if (p.type === 'heart') { c.fillStyle = p.col || '#FF5C8A'; heartPath(p.x, p.y, p.size); c.fill(); }
    else if (p.type === 'star') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col || '#FFD23F'; starPath(0, 0, p.size); c.fill(); }
    else if (p.type === 'sparkle') { c.fillStyle = p.col || '#fff'; starPath(p.x, p.y, p.size * (1 - k * 0.5), 4); c.fill(); }
    else if (p.type === 'confetti') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
    else if (p.type === 'crumb') { c.fillStyle = p.col || '#C98A4B'; ell(c, p.x, p.y, p.size / 2, p.size / 2); c.fill(); }
    else if (p.type === 'bubble') { c.strokeStyle = 'rgba(120,190,255,.9)'; c.lineWidth = 2; c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, p.x, p.y, p.size, p.size); c.fill(); c.stroke(); }
    else if (p.type === 'drop') { c.fillStyle = 'rgba(90,170,255,.85)'; ell(c, p.x, p.y, p.size * 0.35, p.size * 0.6); c.fill(); }
    else if (p.type === 'z') { c.fillStyle = '#fff'; c.font = '900 ' + Math.round(p.size) + 'px ' + FONT; c.textAlign = 'center'; c.fillText('Z', p.x, p.y); }
    else if (p.type === 'emoji') { emoji(c, p.ch, p.x, p.y, p.size, p.rot * 0.1); }
    else if (p.type === 'fly') {
      const e = ease(k);
      const x = lerp(p.x0, p.x1, e), y = lerp(p.y0, p.y1, e) - Math.sin(e * Math.PI) * 80;
      c.globalAlpha = 1; c.translate(x, y); c.rotate(k * TAU);
      const sc = k < 0.2 ? 1 + k * 4 : 1.8 - (k - 0.2) * 1.0;
      c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 4; starPath(0, 0, p.size * sc); c.fill(); c.stroke();
    }
    c.restore();
  }
}

// ---------- Knapper og felles tegning ----------
let hits = [];   // trykkbare områder som er tegnet denne rammen
function hit(x, y, r, fn, extra) { hits.push(Object.assign({ x, y, r, fn }, extra)); }
function roundRect(x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(str, x, y, size, col, opt) {
  opt = opt || {};
  c.font = (opt.weight || 900) + ' ' + Math.round(size) + 'px ' + FONT;
  c.textAlign = opt.align || 'center'; c.textBaseline = 'middle';
  if (opt.stroke) { c.lineWidth = size * 0.18; c.strokeStyle = opt.stroke; c.lineJoin = 'round'; c.strokeText(str, x, y); }
  c.fillStyle = col; c.fillText(str, x, y);
}
function roundButton(x, y, r, ch, opt) {
  opt = opt || {};
  c.save();
  c.fillStyle = 'rgba(0,0,0,.15)'; ell(c, x, y + r * 0.1, r, r); c.fill();
  c.fillStyle = opt.bg || 'rgba(255,255,255,.92)'; ell(c, x, y, r, r); c.fill();
  if (opt.done) {
    // ferdig: grønn knapp med full grønn ring
    c.fillStyle = '#C9F2C2'; ell(c, x, y, r, r); c.fill();
    c.lineWidth = r * 0.18; c.strokeStyle = '#22A045'; c.beginPath(); c.arc(x, y, r * 0.9, 0, TAU); c.stroke();
  } else if (opt.ring != null) {
    // ikke ferdig: tydelig grå bit for det som mangler, og aldri grønn før den er helt full
    c.lineWidth = r * 0.18; c.strokeStyle = 'rgba(60,40,80,.18)'; c.beginPath(); c.arc(x, y, r * 0.9, 0, TAU); c.stroke();
    const v = opt.ring;
    c.strokeStyle = v > 0.66 ? '#FFC21A' : v > 0.33 ? '#FF9A2E' : '#FF5B4B';
    c.beginPath(); c.arc(x, y, r * 0.9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.03, Math.min(0.94, v))); c.stroke();
  }
  if (opt.active) { c.lineWidth = r * 0.12; c.strokeStyle = '#FF8A3D'; c.beginPath(); c.arc(x, y, r * 1.06, 0, TAU); c.stroke(); }
  c.globalAlpha = opt.dim ? 0.35 : 1;
  emoji(c, ch, x, y, r * (opt.k || 1.05));
  c.restore();
  if (opt.badge) {
    c.fillStyle = '#FF4D6D'; ell(c, x + r * 0.72, y - r * 0.72, r * 0.3, r * 0.3); c.fill();
    text('!', x + r * 0.72, y - r * 0.7, r * 0.4, '#fff');
  }
  if (opt.done) checkBadge(x + r * 0.72, y - r * 0.72, r * 0.36);
}
// Grønt merke med hake: «dette er ferdig»
function checkBadge(x, y, r) {
  c.save();
  c.fillStyle = '#fff'; ell(c, x, y, r * 1.18, r * 1.18); c.fill();
  c.fillStyle = '#22A045'; ell(c, x, y, r, r); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.34; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - r * 0.48, y + r * 0.02); c.lineTo(x - r * 0.12, y + r * 0.38); c.lineTo(x + r * 0.5, y - r * 0.36); c.stroke();
  c.restore();
}
// Stjerne som fylles nedenfra, en fjerdedel for hvert behov som er ferdig.
// Når den er helt full, får man stjernen. Fjerdedelene har like mye areal (ikke lik høyde),
// ellers ville den siste fjerdedelen bare vært den lille spissen øverst.
const STAR_LEVELS = (() => {
  // høyden (fra bunnen, r = 1) der arealet under er k av hele stjernen
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.45 : 1; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  const width = (y) => { const xs = []; for (let i = 0; i < 10; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % 10]; if ((y1 <= y) !== (y2 <= y)) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1)); } xs.sort((a, b) => a - b); let w = 0; for (let i = 0; i + 1 < xs.length; i += 2) w += xs[i + 1] - xs[i]; return w; };
  const N = 400, y0 = -1, y1 = Math.sin(0.3 * Math.PI), cum = [0];
  for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + width(y1 - (i - 0.5) / N * (y1 - y0)));
  return (k) => { const want = k * cum[N]; let i = 0; while (i < N && cum[i] < want) i++; return y1 - i / N * (y1 - y0); };
})();
function progressStar(x, y, r, k, t) {
  c.save();
  const full = k >= 1;
  const sc = full ? 1 + Math.sin(t * 6) * 0.06 : 1;
  c.translate(x, y); c.scale(sc, sc);
  c.fillStyle = 'rgba(0,0,0,.14)'; starPath(0, r * 0.08, r); c.fill();
  c.fillStyle = '#ECE6F2'; starPath(0, 0, r); c.fill();
  if (k > 0) {
    c.save(); starPath(0, 0, r); c.clip();
    const top = STAR_LEVELS(Math.min(1, k)) * r;
    c.fillStyle = '#FFC800'; c.fillRect(-r * 1.2, top, r * 2.4, r * 2);
    c.restore();
  }
  // streker mellom fjerdedelene, så man ser hvor mange som mangler
  if (!full) {
    c.save(); starPath(0, 0, r); c.clip();
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, r * 0.07);
    for (let i = 1; i < 4; i++) { const yy = STAR_LEVELS(i / 4) * r; c.beginPath(); c.moveTo(-r * 1.2, yy); c.lineTo(r * 1.2, yy); c.stroke(); }
    c.restore();
  }
  c.strokeStyle = '#E89B00'; c.lineWidth = Math.max(2.5, r * 0.1); c.lineJoin = 'round'; starPath(0, 0, r); c.stroke();
  c.restore();
}
function starPill(x, y, h) {
  const w = h * 2.2;
  c.fillStyle = 'rgba(0,0,0,.12)'; roundRect(x - w, y - h / 2 + 4, w, h, h / 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.92)'; roundRect(x - w, y - h / 2, w, h, h / 2); c.fill();
  c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 3; starPath(x - w + h * 0.55, y, h * 0.36); c.fill(); c.stroke();
  text(String(S.stars), x - w * 0.36, y + 1, h * 0.56, '#2b2140');
  return { x: x - w + h * 0.55, y };
}
let starPos = { x: 0, y: 0 };
function wishBubble(x, y, r, ch, t) {
  const bob = Math.sin(t * 3) * r * 0.06;
  c.fillStyle = 'rgba(0,0,0,.1)'; ell(c, x, y + bob + 4, r, r * 0.86); c.fill();
  c.fillStyle = '#fff';
  ell(c, x, y + bob, r, r * 0.86); c.fill();
  ell(c, x - r * 0.75, y + r * 0.85 + bob, r * 0.2, r * 0.2); c.fill();
  ell(c, x - r * 1.05, y + r * 1.15 + bob, r * 0.12, r * 0.12); c.fill();
  emoji(c, ch, x, y + bob, r * 1.05);
}
const NEED_EMOJI = {}; for (const n of DP.NEEDS) NEED_EMOJI[n.id] = n.icon;
function wishEmoji(id, need) { return need === 'mat' ? DP.FOODS[BYID[id].food].emoji : NEED_EMOJI[need]; }

// Skitt-flekker (i dyrets egne koordinater)
const DIRT_SPOTS = [[-38, -112], [30, -78], [2, -55], [44, -132], [-46, -66], [-52, -200], [50, -168], [10, -128], [-6, -262], [50, -38], [-20, -160]];
function makeDirt(level) {
  const n = level >= 0.99 ? 0 : Math.round(3 + (1 - level) * 4);
  return shuffle(DIRT_SPOTS.slice()).slice(0, n).map((p) => ({ x: p[0] + rnd(-6, 6), y: p[1] + rnd(-6, 6), r: rnd(15, 21), a: 1 }));
}
const parkDirt = {};
for (const a of DP.ANIMALS) parkDirt[a.id] = DIRT_SPOTS.slice(0, 5).map((p, i) => ({ x: p[0], y: p[1], r: 16, a: 1, i }));

// ---------- Scener ----------
let scene = 'title';
let T = 0;
let care = null;
let firstPark = true;
let blinkT = {};

function goPark() {
  if (care) endCare();
  scene = 'park';
  if (firstPark) { firstPark = false; A.say('hello'); }
}

// ---------- Forside ----------
function drawTitle(t) {
  drawHabitat(c, 'eng', 0, 0, W, H, t, 0.68);
  const big = Math.min(W / 9, H / 7, 90);
  text('Dyrepasseren', W / 2, safe.top + H * 0.15, big, '#FF7B2E', { stroke: '#fff' });
  const s = Math.min(W / 4 / 260, H * 0.42 / 340);
  DP.ANIMALS.forEach((a, i) => {
    const x = W / 2 + (i - 1.5) * Math.min(W / 4.2, 280 * s * 1.2), y = H * 0.68 + 10;
    c.save(); c.translate(x, y); c.scale(s, s);
    const wave = Math.sin(t * 5 + i) * 0.5;
    drawAnimal(c, a.id, { t: t + i, armR: 2.4 + wave, eyes: Math.sin(t * 2 + i * 1.7) > 0.8 ? 'happy' : null, mouth: 'smile', lift: Math.abs(Math.sin(t * 3 + i)) * 10 });
    c.restore();
  });
  const r = Math.min(W, H) * 0.11;
  const pulse = 1 + Math.sin(t * 4) * 0.05;
  const bx = W / 2, by = H * 0.86 - safe.bottom * 0.5;
  c.fillStyle = 'rgba(0,0,0,.15)'; ell(c, bx, by + 6, r * pulse, r * pulse); c.fill();
  c.fillStyle = '#3FBF5F'; ell(c, bx, by, r * pulse, r * pulse); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - r * 0.3, by - r * 0.45); c.lineTo(bx + r * 0.5, by); c.lineTo(bx - r * 0.3, by + r * 0.45); c.closePath(); c.fill();
  hit(bx, by, r * 1.2, () => { A.sfx.pop(); goPark(); });
  hit(W / 2, H / 2, Math.max(W, H), () => { A.sfx.pop(); goPark(); });
}

// ---------- Dyreparken ----------
function parkCards() {
  const top = safe.top + Math.min(90, H * 0.14), pad = 12;
  const x0 = safe.left + pad, x1 = W - safe.right - pad, y1 = H - safe.bottom - pad;
  const w = x1 - x0, h = y1 - top;
  const cols = w / h > 2.2 ? 4 : 2, rows = 4 / cols;
  const cw = (w - pad * (cols - 1)) / cols, ch = (h - pad * (rows - 1)) / rows;
  return DP.ANIMALS.map((a, i) => ({ a, x: x0 + (i % cols) * (cw + pad), y: top + Math.floor(i / cols) * (ch + pad), w: cw, h: ch }));
}
function drawPark(t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffd59a'); g.addColorStop(1, '#fff3d6');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const th = Math.min(90, H * 0.14);
  // lyd av/på
  const br = Math.min(th * 0.34, 30);
  const avail = W - safe.left - safe.right - 2 * (br * 3.6 + 24);
  text('Dyrepasseren', W / 2, safe.top + th * 0.5, Math.min(th * 0.5, avail / 7.2), '#FF7B2E', { stroke: '#fff' });
  roundButton(safe.left + 16 + br, safe.top + th * 0.5, br, S.sound ? '🔊' : '🔇', { k: 0.9 });
  hit(safe.left + 16 + br, safe.top + th * 0.5, br * 1.3, () => { S.sound = !S.sound; A.setMuted(!S.sound); save(); A.sfx.click(); });
  starPos = starPill(W - safe.right - 16, safe.top + th * 0.5, br * 1.6);

  for (const cd of parkCards()) {
    const { a, x, y, w, h } = cd;
    const st = S.animals[a.id];
    c.save();
    c.fillStyle = 'rgba(0,0,0,.14)'; roundRect(x, y + 6, w, h, 24); c.fill();
    roundRect(x, y, w, h, 24); c.clip();
    drawHabitat(c, a.habitat, x, y, w, h, t, 0.62);
    const happy = allHappy(a.id);
    const wish = wishOf(a.id);
    const s = Math.min(h * 0.78 / 360, w * 0.6 / 260);
    const ax = x + w * 0.45, gy = y + h * 0.95;
    c.translate(ax, gy); c.scale(s, s);
    const bl = (blinkT[a.id] || 0) > 0;
    const P = { t: t + a.pitch * 3, blink: bl, wear: st.wear && wearItems(st.wear), tired: wish === 'sove' };
    if (st.needs.bad < 0.5) P.dirt = parkDirt[a.id].slice(0, Math.round((1 - st.needs.bad) * 5));
    if (happy) { P.lift = Math.abs(Math.sin(t * 3.5)) * 18; P.eyes = 'happy'; P.mouth = 'grin'; P.armL = P.armR = 2.3 + Math.sin(t * 7) * 0.3; }
    else if (wish === 'sove') { P.eyes = 'closed'; P.mouth = Math.sin(t * 0.8) > 0.6 ? 'yawn' : 'smile'; }
    drawAnimal(c, a.id, P);
    c.restore();
    if (wish) wishBubble(x + w * 0.8, y + h * 0.25, Math.min(w, h) * 0.13, wishEmoji(a.id, wish), t + a.pitch);
    else if (happy && Math.random() < 0.04) addPart({ type: 'heart', x: ax + rnd(-40, 40), y: gy - h * 0.6, vy: -50, life: 1.6, size: 14 });
    c.fillStyle = 'rgba(255,255,255,.85)'; roundRect(x + 10, y + 10, Math.min(w * 0.5, 150), Math.min(34, h * 0.13), 14); c.fill();
    text(a.name, x + 10 + Math.min(w * 0.5, 150) / 2, y + 10 + Math.min(34, h * 0.13) / 2 + 1, Math.min(22, h * 0.08), '#2b2140');
    const pr = Math.min(34, h * 0.13) * 0.85;
    progressStar(x + 10 + pr * 1.05, y + 10 + Math.min(34, h * 0.13) + pr * 1.35, pr, starProgress(a.id), t);
    hits.push({ rect: [x, y, w, h], fn: () => { A.sfx.pop(); startCare(a.id); } });
  }
}
// Det dyret har på seg: én ting for hver gruppe (hode, briller, hals, genser, bukser).
function wearItems(wear) {
  const out = {};
  for (const g of DP.WEAR_GROUPS) {
    const it = DP.ITEMS.find((i) => i.id === wear[g.id]);
    if (it) out[g.id] = it;
  }
  return out;
}
const groupItems = (g) => DP.ITEMS.filter((it) => it.slot === g);
// Ny pynt: låst opp siden forrige gang barnet åpnet pynten.
const isNewItem = (it) => it.stars > (care && care.seenBefore != null ? care.seenBefore : S.seenStars) && it.stars <= S.stars;

// ---------- Stell av ett dyr ----------
const MODES = [
  { id: 'mat', icon: '🍽️' }, { id: 'bad', icon: '🛁' }, { id: 'lek', icon: '⚽' }, { id: 'sove', icon: '🌙' }, { id: 'pynt', icon: '👒' }
];
function startCare(id) {
  const st = S.animals[id];
  care = {
    id, mode: null, t: 0, action: null, lay: null, group: 'head',
    dirt: makeDirt(st.needs.bad), foam: [], showerT: -1, cleanSaid: false,
    foods: [], wrong: 0,
    ball: null, catches: 0,
    night: false, nightK: 0, woke: false,
    drag: null, tickles: 0, yawnT: 3
  };
  scene = 'care';
  const wish = wishOf(id);
  A.say(['hi_' + id, wish ? 'wish_' + wish : 'wish_none'], BYID[id].pitch);
}
function endCare() {
  if (!care) return;
  A.stopLullaby();
  care = null; save();
}
function say(keys) { A.say(keys, care ? BYID[care.id].pitch : 1); }
function sayAfter(keys) { A.sayAfter(keys, care ? BYID[care.id].pitch : 1); }
function act(type, dur, extra) { care.action = Object.assign({ type, t: 0, dur }, extra); }
function setNeed(n, v) {
  const st = S.animals[care.id];
  st.needs[n] = clamp(v, 0, 1);
  if (st.needs[n] >= 0.99) { st.fullUntil = st.fullUntil || {}; st.fullUntil[n] = Date.now() + 5 * 60 * 1000; }
  dirtySave = true;
  if (!st.celebrated && allHappy(care.id)) {
    st.celebrated = true; st.hold = Date.now() + 2 * 60 * 1000;
    setTimeout(celebrate, 900);
  }
}
function celebrate() {
  if (!care) return;
  const L = care.lay;
  act('celebrate', 3);
  A.sfx.fanfare();
  burst('confetti', W / 2, H * 0.3, 60, { cols: ['#FF5C8A', '#FFD23F', '#3FBF5F', '#4FA3FF', '#B58CFF'], up: 250, g: 400, size: 14, life: 2 });
  burst('heart', L.ax, L.gy - 200 * L.s, 10, { up: 120, g: -40, size: 16, life: 1.6 });
  const before = S.stars;
  S.stars++;
  save();
  say(['happy', 'star']);
  addPart({ type: 'fly', x: W / 2, y: H * 0.45, x0: W / 2, y0: H * 0.45, x1: starPos.x, y1: starPos.y, life: 1.6, size: Math.min(W, H) * 0.08,
    onEnd: () => { A.sfx.star(); burst('sparkle', starPos.x, starPos.y, 10, { g: 0, size: 10, life: 0.6, col: '#FFD23F' }); } });
  const fresh = DP.ITEMS.filter((it) => it.stars > before && it.stars <= S.stars);
  if (fresh.length) sayAfter('new_item');
}

function careLayout(mode) {
  const land = W > H * 1.1;
  const tb = clamp(Math.min(W, H) * 0.15, 70, 112);
  const top = safe.top + 64;
  const bottom = H - safe.bottom - tb;
  const n = slotCount(mode);
  const slots = [], tabs = [];
  let ax, gy, s, sz, tsz = 0;
  if (land) {
    const cols = Math.ceil(n / 4);
    sz = clamp(Math.min((bottom - top) / 4.4, W * 0.1), 56, 120);
    // pynt: en kolonne med faner (hode, briller, hals, genser, bukser) helt til høyre
    if (mode === 'pynt') {
      tsz = clamp(Math.min((bottom - top) / 5.6, sz * 0.82), 44, 92);
      const tx = W - safe.right - 14 - tsz * 0.55;
      DP.WEAR_GROUPS.forEach((g, i) => tabs.push({ g: g.id, icon: g.icon, x: tx, y: top + (bottom - top) / 2 + (i - 2) * tsz * 1.12 }));
    }
    const tabW = tabs.length ? tsz * 1.25 : 0;
    const colW = cols * sz * 1.2;
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / 4), row = i % 4, per = Math.min(4, n - col * 4);
      slots.push({ x: W - safe.right - 20 - tabW - colW + sz * 1.2 * (col + 0.5), y: top + (bottom - top) / 2 + (row - (per - 1) / 2) * sz * 1.15 });
    }
    const areaW = W - colW - tabW - safe.left - safe.right - 20;
    ax = safe.left + areaW / 2 + 10; gy = bottom - 10;
    s = Math.min((gy - top) / 370, areaW * 0.55 / 260);
  } else {
    const rows = Math.ceil(n / 4);
    sz = clamp(Math.min(W / 5, (bottom - top) / 7), 56, 110);
    const rowH = sz * 1.15;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4), col = i % 4, per = Math.min(4, n - row * 4);
      slots.push({ x: W / 2 + (col - (per - 1) / 2) * sz * 1.22, y: bottom - rows * rowH + rowH * (row + 0.5) - 6 });
    }
    let tabH = 0;
    if (mode === 'pynt') {
      tsz = clamp(Math.min(W / 6.4, sz * 0.8), 44, 88);
      tabH = tsz * 1.2;
      const ty = bottom - rows * rowH - tabH / 2 - 4;
      DP.WEAR_GROUPS.forEach((g, i) => tabs.push({ g: g.id, icon: g.icon, x: W / 2 + (i - 2) * tsz * 1.18, y: ty }));
    }
    gy = bottom - rows * rowH - tabH - 14; ax = W / 2;
    s = Math.min((gy - top) / 370, W * 0.72 / 260);
  }
  return { ax, gy, s, slots, sz, tb, land, bottom, tabs, tsz };
}
function slotCount(mode) { return { mat: 3, bad: 2, lek: 1, sove: 1, pynt: groupItems(care.group).length }[mode] || 0; }

function setMode(m) {
  if (care.night && m !== 'sove') wake(true);
  const st = S.animals[care.id];
  const same = care.mode === m;
  care.mode = m;
  A.sfx.click();
  if (m === 'mat') {
    if (!same) newFoods();
    say(st.needs.mat >= 0.99 ? 'full' : 'food_go');
  } else if (m === 'bad') {
    if (!care.dirt.length && st.needs.bad < 0.99) care.dirt = makeDirt(st.needs.bad);
    say(care.dirt.some((d) => d.a > 0.02) ? 'bath_go' : care.foam.length ? 'shower' : 'clean');
  } else if (m === 'lek') {
    if (!care.ball) care.ball = { x: 0, y: 0, state: 'rest', t: 0, rot: 0, placed: false };
    say('play_go');
  } else if (m === 'sove') {
    if (!care.night) say(st.needs.sove >= 0.95 ? 'not_tired' : 'sleep_go');
  } else if (m === 'pynt') {
    if (!same) {
      care.seenBefore = S.seenStars;
      // er det kommet ny pynt, vises gruppa der den ligger
      const fresh = DP.ITEMS.find(isNewItem);
      if (fresh) care.group = fresh.slot;
    }
    S.seenStars = S.stars; dirtySave = true;
    say('dress_go');
  }
}
function newFoods() {
  const right = BYID[care.id].food;
  const others = shuffle(Object.keys(DP.FOODS).filter((f) => f !== right)).slice(0, 2);
  care.foods = shuffle([right, ...others]).map((f, i) => ({ f, slot: i, x: null, y: null, state: 'idle', k: 0, bites: 0 }));
}

function mouthPos() { const L = care.lay; return { x: L.ax, y: L.gy - (178 + 10) * L.s }; }
function onAnimal(x, y) {
  const L = care.lay; const lx = (x - L.ax) / L.s, ly = (y - L.gy) / L.s;
  return (lx / 105) * (lx / 105) + ((ly + 165) / 185) * ((ly + 165) / 185) <= 1;
}

// mat
function feed(fd) {
  const st = S.animals[care.id];
  if (st.needs.mat >= 0.99) { reject(fd, 'full'); return; }
  if (fd.f !== BYID[care.id].food) { care.wrong++; reject(fd, ['no_thanks', 'want_' + care.id]); return; }
  care.wrong = 0;
  fd.state = 'fly'; fd.k = 0; fd.fx = fd.x; fd.fy = fd.y;
  A.sfx.throw();
}
function reject(fd, keys) {
  fd.state = 'back';
  act('shake', 0.9);
  A.sfx.nope();
  say(keys);
}
function updateFoods(dt) {
  const L = care.lay;
  for (const fd of care.foods) {
    const home = L.slots[fd.slot];
    if (!home) continue;
    if (fd.x == null) { fd.x = home.x; fd.y = home.y + 60; }
    if (fd.state === 'idle' || fd.state === 'back') {
      const k = 1 - Math.exp(-(fd.state === 'back' ? 8 : 12) * dt);
      fd.x = lerp(fd.x, home.x, k); fd.y = lerp(fd.y, home.y, k);
      if (fd.state === 'back' && Math.hypot(fd.x - home.x, fd.y - home.y) < 3) fd.state = 'idle';
    } else if (fd.state === 'fly') {
      fd.k += dt / 0.45;
      const m = mouthPos(), e = ease(fd.k);
      fd.x = lerp(fd.fx, m.x, e); fd.y = lerp(fd.fy, m.y, e) - Math.sin(e * Math.PI) * 60;
      if (fd.k >= 1) { fd.state = 'eat'; fd.k = 0; act('eat', 1.5); }
    } else if (fd.state === 'eat') {
      const m = mouthPos(); fd.x = m.x; fd.y = m.y;
      const prev = fd.bites; fd.k += dt;
      fd.bites = Math.min(3, Math.floor(fd.k / 0.45));
      if (fd.bites > prev) { A.sfx.chomp(); burst('crumb', m.x, m.y, 6, { up: 60, size: 7 * L.s + 3, col: fd.f === 'honning' ? '#F2B233' : fd.f === 'fisk' ? '#9FC7E8' : fd.f === 'gulrot' ? '#FF8A2B' : '#C0623A' }); }
      if (fd.k >= 1.45) {
        fd.state = 'done';
        const st = S.animals[care.id];
        const v = Math.min(1, st.needs.mat + 0.5);
        burst('heart', m.x, m.y - 30, 5, { up: 100, g: -30, size: 14 });
        say(v >= 0.99 ? ['yum', 'full'] : 'yum');
        setNeed('mat', v >= 0.99 ? 1 : v);
        setTimeout(() => { if (care && care.mode === 'mat') newFoods(); }, 500);
      }
    }
  }
}

// bad
function scrub(x, y, dist) {
  const L = care.lay;
  if (!onAnimal(x, y)) return;
  const lx = (x - L.ax) / L.s, ly = (y - L.gy) / L.s;
  let hitDirt = false;
  for (const d of care.dirt) {
    if (d.a <= 0.02) continue;
    if (Math.hypot(lx - d.x, ly - d.y) < d.r + 34) { d.a -= dist / L.s * 0.006; hitDirt = true; }
  }
  if (care.foam.length < 70 && Math.random() < 0.6) care.foam.push({ x: lx + rnd(-10, 10), y: ly + rnd(-10, 10), r: rnd(8, 16) });
  care.scrubSnd = (care.scrubSnd || 0) + dist;
  if (care.scrubSnd > 60) { care.scrubSnd = 0; A.sfx.scrub(); if (Math.random() < 0.5) A.sfx.bubble(); }
  if (hitDirt && care.dirt.every((d) => d.a <= 0.02) && !care.cleanSaid) {
    care.cleanSaid = true;
    burst('sparkle', L.ax, L.gy - 150 * L.s, 10, { g: 0, size: 12, life: 0.8 });
    say('shower');
  }
}
function shower() {
  if (care.showerT >= 0) return;
  if (care.dirt.some((d) => d.a > 0.02) && care.foam.length < 3) { A.sfx.nope(); say('bath_go'); return; }
  care.showerT = 0;
  A.sfx.splash();
}
function updateShower(dt) {
  if (care.showerT < 0) return;
  const L = care.lay;
  care.showerT += dt;
  for (let i = 0; i < 4; i++) addPart({ type: 'drop', x: L.ax + rnd(-110, 110) * L.s, y: L.gy - 380 * L.s, vy: rnd(300, 450), g: 600, life: 0.8, size: rnd(10, 16) });
  care.foam = care.foam.filter(() => Math.random() > dt * 3);
  for (const d of care.dirt) d.a -= dt * 0.8;
  if (care.showerT > 1.6) {
    care.showerT = -1; care.foam = [];
    const st = S.animals[care.id];
    const wasDirty = care.dirt.length > 0 && st.needs.bad < 0.99;
    care.dirt = []; care.cleanSaid = false;
    burst('sparkle', L.ax, L.gy - 170 * L.s, 14, { g: 0, size: 14, life: 1, max: 200 });
    A.sfx.sparkle();
    act('tickle', 0.9);
    if (wasDirty || st.needs.bad < 0.99) { say('clean'); setNeed('bad', 1); }
  }
}

// lek
function updateBall(dt) {
  const b = care.ball; if (!b) return;
  const L = care.lay;
  const home = L.slots[0];
  b.rot += dt * (b.state === 'fly' || b.state === 'back' ? 10 : 0);
  if (!b.placed && home) { b.x = home.x; b.y = home.y; b.placed = true; }
  const hand = { x: L.ax, y: L.gy - 300 * L.s - (care.action && care.action.type === 'catch' ? 0 : 0) };
  if (b.state === 'rest' && home) {
    const k = 1 - Math.exp(-10 * dt); b.x = lerp(b.x, home.x, k); b.y = lerp(b.y, home.y, k);
  } else if (b.state === 'fly') {
    b.t += dt / 0.8; const e = b.t;
    b.x = lerp(b.fx, hand.x, e); b.y = lerp(b.fy, hand.y, e) - Math.sin(e * Math.PI) * 140 * L.s;
    if (b.t > 0.55 && (!care.action || care.action.type !== 'catch')) act('catch', 1.3);
    if (b.t >= 1) {
      b.state = 'held'; b.t = 0; A.sfx.boing();
      burst('star', hand.x, hand.y, 6, { size: 9, g: 200, up: 80 });
      const st = S.animals[care.id];
      care.catches++;
      const v = Math.min(1, st.needs.lek + 0.34);
      say(v >= 0.99 && st.needs.lek < 0.99 ? ['caught', 'fun'] : 'caught');
      setNeed('lek', v >= 0.99 ? 1 : v);
    }
  } else if (b.state === 'held') {
    b.t += dt; b.x = hand.x; b.y = hand.y - Math.sin(b.t * 8) * 6;
    if (b.t > 0.7) { b.state = 'back'; b.t = 0; b.fx = b.x; b.fy = b.y; A.sfx.throw(); }
  } else if (b.state === 'back') {
    b.t += dt / 0.9; const e = clamp(b.t, 0, 1);
    b.x = lerp(b.fx, home.x, e); b.y = lerp(b.fy, home.y, e) - Math.sin(e * Math.PI) * 180 * L.s;
    if (b.t >= 1) { b.state = 'rest'; A.sfx.boing(); }
  }
}
function throwBall() {
  const b = care.ball;
  if (!b || (b.state !== 'rest' && b.state !== 'drag')) return;
  b.state = 'fly'; b.t = 0; b.fx = b.x; b.fy = b.y; A.sfx.throw();
}

// sove
function toggleLamp() {
  const st = S.animals[care.id];
  if (care.night) { if (st.needs.sove >= 0.99) wake(false); else { A.sfx.nope(); } return; }
  if (st.needs.sove >= 0.95) { act('shake', 0.8); A.sfx.nope(); say('not_tired'); return; }
  care.night = true; care.woke = false;
  A.sfx.click();
  say('goodnight');
  setTimeout(() => { if (care && care.night) A.startLullaby(); }, 900);
}
function wake(silent) {
  care.night = false;
  A.stopLullaby();
  if (!silent) {
    A.sfx.wake(); say('goodmorning'); act('stretch', 1.6);
    burst('sparkle', care.lay.ax, care.lay.gy - 200 * care.lay.s, 10, { g: 0, size: 12 });
  }
}
function updateNight(dt) {
  care.nightK = clamp(care.nightK + (care.night ? dt : -dt) * 1.5, 0, 1);
  if (!care.night) return;
  const st = S.animals[care.id];
  if (care.nightK >= 1 && st.needs.sove < 1) {
    const v = st.needs.sove + dt / 6;
    setNeed('sove', v >= 0.995 ? 1 : v);
    if (v >= 0.995) A.sfx.sparkle();
  }
  const L = care.lay;
  if (Math.random() < dt * 1.3) addPart({ type: 'z', x: L.ax + 60 * L.s, y: L.gy - 250 * L.s, vx: 30, vy: -50, life: 2.2, size: 18 + Math.random() * 16 });
}

// pynt
function setGroup(g) {
  if (care.group === g) return;
  care.group = g;
  A.sfx.click();
}
function wearItem(it) {
  if (!itemUnlocked(it)) { A.sfx.nope(); say('locked'); return; }
  const st = S.animals[care.id];
  st.wear = st.wear || {};
  if (st.wear[it.slot] === it.id) { delete st.wear[it.slot]; A.sfx.pop(); }
  else {
    st.wear[it.slot] = it.id; A.sfx.dress();
    const L = care.lay;
    burst('sparkle', L.ax, L.gy - 240 * L.s, 10, { g: 0, size: 12, life: 0.8 });
    act('tickle', 0.8);
    if (Math.random() < 0.5) say('pretty');
  }
  dirtySave = true;
}

function tickle() {
  care.tickles++;
  act('tickle', 1);
  A.sfx.giggle();
  const L = care.lay;
  burst('heart', L.ax, L.gy - 200 * L.s, 4, { up: 120, g: -40, size: 14, life: 1.3 });
  if (care.tickles % 3 === 1) say('tickle');
}

function animalPose(dt) {
  const st = S.animals[care.id];
  const t = care.t;
  const P = { t, wear: wearItems(st.wear || {}), dirt: care.dirt, foam: care.foam };
  const wish = wishOf(care.id);
  P.tired = wish === 'sove';
  blinkT[care.id] = (blinkT[care.id] || 0) - dt;
  P.blink = blinkT[care.id] > 0;
  if (care.drag) {
    P.lookX = clamp((care.drag.x - care.lay.ax) / (200 * care.lay.s), -1, 1);
    P.lookY = clamp((care.drag.y - (care.lay.gy - 214 * care.lay.s)) / (200 * care.lay.s), -1, 1);
  }
  if (care.nightK > 0.5) { P.sleep = true; P.eyes = 'closed'; P.blanket = true; P.mouth = 'smile'; return P; }
  if (wish === 'sove' && !care.action) {
    care.yawnT -= dt;
    if (care.yawnT < 0) { P.mouth = 'yawn'; P.eyes = 'closed'; if (care.yawnT < -1.2) care.yawnT = rnd(4, 7); }
  }
  const ac = care.action;
  if (ac) {
    ac.t += dt;
    const k = ac.t / ac.dur;
    if (ac.type === 'eat') { P.mouth = 'chew'; P.eyes = 'happy'; }
    else if (ac.type === 'shake') { P.shake = Math.sin(ac.t * 22) * 0.16 * (1 - k); P.mouth = 'flat'; }
    else if (ac.type === 'tickle') { P.tilt = Math.sin(ac.t * 25) * 0.07 * (1 - k); P.eyes = 'happy'; P.mouth = 'grin'; P.blush = true; P.armL = P.armR = 1.2; }
    else if (ac.type === 'celebrate') { P.lift = Math.abs(Math.sin(ac.t * 7)) * 40; P.eyes = 'happy'; P.mouth = 'grin'; P.armL = P.armR = 2.6 + Math.sin(ac.t * 14) * 0.3; P.blush = true; }
    else if (ac.type === 'catch') { P.armL = P.armR = 2.8; P.mouth = 'open'; P.lift = Math.sin(clamp(k, 0, 1) * Math.PI) * 18; P.lookY = -1; }
    else if (ac.type === 'stretch') { P.armL = P.armR = 2.9; P.mouth = k < 0.6 ? 'yawn' : 'grin'; P.eyes = k < 0.6 ? 'closed' : 'happy'; }
    if (ac.t >= ac.dur) care.action = null;
  }
  // åpne munnen når maten kommer nær
  if (care.drag && care.drag.kind === 'food') {
    const m = mouthPos();
    if (Math.hypot(care.drag.x - m.x, care.drag.y - m.y) < 160 * care.lay.s) P.mouth = 'open';
  }
  if (care.foods.some((f) => f.state === 'fly')) P.mouth = 'open';
  return P;
}

function drawCare(dt) {
  const a = BYID[care.id];
  const st = S.animals[care.id];
  care.t += dt;
  const target = careLayout(care.mode);
  if (!care.lay) care.lay = Object.assign({}, target);
  const k = 1 - Math.exp(-7 * dt);
  care.lay = Object.assign({}, target, { ax: lerp(care.lay.ax, target.ax, k), gy: lerp(care.lay.gy, target.gy, k), s: lerp(care.lay.s, target.s, k) });
  const L = care.lay;

  if (care.mode === 'mat') updateFoods(dt);
  updateShower(dt);
  if (care.mode === 'lek') updateBall(dt);
  updateNight(dt);

  drawHabitat(c, a.habitat, 0, 0, W, H, care.t, Math.min(0.92, (L.gy - 30 * L.s) / H));

  // dyret
  const P = animalPose(dt);
  c.save(); c.translate(L.ax, L.gy); c.scale(L.s, L.s);
  drawAnimal(c, a.id, P);
  c.restore();

  // natt
  if (care.nightK > 0) {
    c.fillStyle = 'rgba(16,20,64,' + (0.68 * care.nightK) + ')'; c.fillRect(0, 0, W, H);
    c.globalAlpha = care.nightK;
    const mx = W * 0.62, my = safe.top + 70, mr = 34;
    c.fillStyle = '#FFF6C8';
    c.beginPath(); c.arc(mx, my, mr, Math.PI * 0.32, Math.PI * 1.68, false);
    c.arc(mx + mr * 0.55, my - mr * 0.1, mr * 0.88, Math.PI * 1.45, Math.PI * 0.55, true); c.closePath(); c.fill();
    for (let i = 0; i < 24; i++) {
      const sx = (Math.sin(i * 91.7) * 0.5 + 0.5) * W, sy = (Math.sin(i * 47.3) * 0.5 + 0.5) * H * 0.5;
      c.fillStyle = 'rgba(255,255,220,' + (0.5 + 0.5 * Math.sin(care.t * 2 + i)) + ')';
      starPath(sx, sy, 4 + (i % 3) * 2, 4); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ønskeboble
  const wish = wishOf(care.id);
  if (wish && !care.night && !care.action) {
    const r = clamp(40 * L.s, 26, 52);
    const bx = Math.min(L.ax + 150 * L.s + r * 0.6, W - safe.right - r - 12);
    wishBubble(bx, Math.max(safe.top + 90 + r, L.gy - 330 * L.s), r, wishEmoji(care.id, wish), care.t);
  }

  drawModeItems(dt);
  drawParts();

  // toppfelt
  const hr = 28;
  roundButton(safe.left + 16 + hr, safe.top + 14 + hr, hr, '🏠', { k: 0.95 });
  hit(safe.left + 16 + hr, safe.top + 14 + hr, hr * 1.4, () => { A.sfx.click(); A.stopVoice(); goPark(); });
  starPos = starPill(W - safe.right - 16, safe.top + 14 + hr, hr * 1.6);
  // hvor nær stjernen dette dyret er
  if (!care.night) progressStar(W / 2, safe.top + 14 + hr * 1.1, hr * 1.45, starProgress(care.id), care.t);

  // verktøylinje
  const tb = L.tb;
  const ty = H - safe.bottom - tb / 2;
  c.fillStyle = 'rgba(255,250,240,.88)';
  roundRect(safe.left + 6, H - safe.bottom - tb - 4, W - safe.left - safe.right - 12, tb + safe.bottom, 26); c.fill();
  const r = Math.min(tb * 0.4, (W - 24) / 11.5);
  const gap = Math.min(r * 2.6, (W - 24) / 5);
  MODES.forEach((m, i) => {
    const x = W / 2 + (i - 2) * gap;
    const isWish = wish === m.id && care.mode !== m.id;
    const y = ty - (isWish ? Math.abs(Math.sin(care.t * 4)) * r * 0.18 : 0);
    const ring = m.id === 'pynt' ? null : st.needs[m.id];
    const done = m.id !== 'pynt' && needDone(care.id, m.id);
    const badge = m.id === 'pynt' && DP.ITEMS.some((it) => it.stars > S.seenStars && it.stars <= S.stars);
    roundButton(x, y, r, m.icon, { ring, done, active: care.mode === m.id, badge, k: 0.95 });
    hit(x, y, Math.max(r * 1.15, gap / 2), () => setMode(m.id));
  });
}

function drawItemBg(x, y, sz, on) {
  c.fillStyle = 'rgba(0,0,0,.12)'; ell(c, x, y + 5, sz * 0.48, sz * 0.48); c.fill();
  c.fillStyle = on ? '#FFE7A8' : 'rgba(255,255,255,.85)'; ell(c, x, y, sz * 0.48, sz * 0.48); c.fill();
}
function drawModeItems(dt) {
  const L = care.lay, sz = L.sz;
  if (care.mode === 'mat') {
    for (const fd of care.foods) {
      const home = L.slots[fd.slot]; if (!home) continue;
      if (fd.state !== 'done') drawItemBg(home.x, home.y, sz, false);
    }
    const hint = care.wrong >= 2;
    for (const fd of care.foods) {
      if (fd.state === 'done' || fd.x == null) continue;
      let size = sz * 0.72, rot = 0;
      if (fd.state === 'eat') size *= 1 - fd.bites * 0.28;
      if (fd.state === 'fly' || fd.state === 'eat') size *= 0.85;
      if (hint && fd.state === 'idle' && fd.f === BYID[care.id].food) rot = Math.sin(care.t * 10) * 0.25;
      emoji(c, DP.FOODS[fd.f].emoji, fd.x, fd.y, size, rot);
    }
  } else if (care.mode === 'bad') {
    const sp = L.slots[0], sh = L.slots[1];
    drawItemBg(sp.x, sp.y, sz, care.drag && care.drag.kind === 'sponge');
    const ready = care.foam.length > 0 && !care.dirt.some((d) => d.a > 0.02);
    drawItemBg(sh.x, sh.y, sz, ready);
    const pul = ready ? 1 + Math.sin(care.t * 6) * 0.1 : 1;
    c.globalAlpha = ready || care.showerT >= 0 ? 1 : 0.45;
    emoji(c, '🚿', sh.x, sh.y, sz * 0.7 * pul);
    c.globalAlpha = 1;
    if (care.showerT >= 0) emoji(c, '🚿', L.ax + 40 * L.s, L.gy - 400 * L.s, 90 * L.s + 30, -0.3);
    const d = care.drag && care.drag.kind === 'sponge' ? care.drag : null;
    emoji(c, '🧽', d ? d.x : sp.x, d ? d.y : sp.y, sz * (d ? 0.85 : 0.7), d ? Math.sin(care.t * 20) * 0.2 : 0);
  } else if (care.mode === 'lek') {
    const home = L.slots[0], b = care.ball;
    drawItemBg(home.x, home.y, sz, false);
    if (b && b.state !== 'held') emoji(c, '⚽', b.x, b.y, sz * 0.68, b.rot);
    else if (b) emoji(c, '⚽', b.x, b.y, sz * 0.68, b.rot);
  } else if (care.mode === 'sove') {
    const sl = L.slots[0];
    const st = S.animals[care.id];
    const sunReady = care.night && st.needs.sove >= 0.99;
    drawItemBg(sl.x, sl.y, sz, !care.night || sunReady);
    const pul = (!care.night && st.needs.sove < 0.95) || sunReady ? 1 + Math.sin(care.t * 5) * 0.08 : 1;
    c.globalAlpha = care.night && !sunReady ? 0.5 : 1;
    emoji(c, care.night ? '☀️' : '💡', sl.x, sl.y, sz * 0.66 * pul);
    c.globalAlpha = 1;
    hit(sl.x, sl.y, sz * 0.6, toggleLamp);
  } else if (care.mode === 'pynt') {
    const st = S.animals[care.id];
    // fanene: hode, briller, hals, genser, bukser
    for (const tb of L.tabs) {
      const on = tb.g === care.group;
      const r = L.tsz * 0.5 * (on ? 1.08 : 1);
      c.fillStyle = 'rgba(0,0,0,.14)'; roundRect(tb.x - r, tb.y - r + 4, r * 2, r * 2, r * 0.45); c.fill();
      c.fillStyle = on ? '#FFD23F' : 'rgba(255,255,255,.8)'; roundRect(tb.x - r, tb.y - r, r * 2, r * 2, r * 0.45); c.fill();
      if (on) { c.strokeStyle = '#E89B00'; c.lineWidth = 3; c.stroke(); }
      c.globalAlpha = on ? 1 : 0.75; emoji(c, tb.icon, tb.x, tb.y, L.tsz * 0.58); c.globalAlpha = 1;
      // prikk: noe i denne gruppa er på, eller det er kommet noe nytt her
      if (groupItems(tb.g).some(isNewItem)) { c.fillStyle = '#FF4F5E'; ell(c, tb.x + r * 0.72, tb.y - r * 0.72, r * 0.2, r * 0.2); c.fill(); }
      else if (st.wear && st.wear[tb.g]) { c.fillStyle = '#3FBF5F'; ell(c, tb.x + r * 0.72, tb.y - r * 0.72, r * 0.17, r * 0.17); c.fill(); }
      hit(tb.x, tb.y, L.tsz * 0.6, () => setGroup(tb.g));
    }
    groupItems(care.group).forEach((it, i) => {
      const sl = L.slots[i]; if (!sl) return;
      const worn = st.wear && st.wear[it.slot] === it.id;
      drawItemBg(sl.x, sl.y, sz, worn);
      if (itemUnlocked(it)) {
        wearIcon(c, it, sl.x, sl.y, sz);
      } else {
        c.globalAlpha = 0.3; wearIcon(c, it, sl.x, sl.y, sz); c.globalAlpha = 1;
        emoji(c, '🔒', sl.x + sz * 0.25, sl.y + sz * 0.22, sz * 0.32);
        c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 2; starPath(sl.x - sz * 0.26, sl.y - sz * 0.26, sz * 0.15); c.fill(); c.stroke();
        text(String(it.stars), sl.x - sz * 0.26, sl.y - sz * 0.25, sz * 0.16, '#5a3a00');
      }
      hit(sl.x, sl.y, sz * 0.55, () => wearItem(it));
    });
  }
}

// ---------- Trykk og dra ----------
let pointerId = null;
function pos(e) { return { x: e.clientX, y: e.clientY }; }
function findHit(x, y) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (h.rect) { if (x >= h.rect[0] && x <= h.rect[0] + h.rect[2] && y >= h.rect[1] && y <= h.rect[1] + h.rect[3]) return h; }
    else if (Math.hypot(x - h.x, y - h.y) <= h.r) return h;
  }
  return null;
}
function down(x, y) {
  A.init();
  if (scene === 'title') return;   // forsiden reagerer når fingeren slippes (se up)
  if (scene !== 'care') { const h = findHit(x, y); if (h) h.fn(); return; }
  const L = care.lay;
  // knapper i verktøylinja og toppen går først
  const tbTop = H - safe.bottom - L.tb - 4;
  if (y >= tbTop || y < safe.top + 80) { const h = findHit(x, y); if (h) { h.fn(); return; } }
  if (care.mode === 'mat') {
    let best = null, bd = L.sz * 0.6;
    for (const fd of care.foods) { if (fd.state !== 'idle' && fd.state !== 'back') continue; const d = Math.hypot(x - fd.x, y - fd.y); if (d < bd) { bd = d; best = fd; } }
    if (best) { best.state = 'drag'; care.drag = { kind: 'food', item: best, x, y, sx: x, sy: y, ox: best.x - x, oy: best.y - y, moved: false }; A.sfx.tap(); return; }
  } else if (care.mode === 'lek') {
    const b = care.ball;
    if (b && b.state === 'rest' && Math.hypot(x - b.x, y - b.y) < L.sz * 0.7) { b.state = 'drag'; care.drag = { kind: 'ball', x, y, sx: x, sy: y, moved: false }; return; }
  } else if (care.mode === 'bad') {
    const sh = L.slots[1];
    if (Math.hypot(x - sh.x, y - sh.y) < L.sz * 0.6) { shower(); return; }
    const sp = L.slots[0];
    if (Math.hypot(x - sp.x, y - sp.y) < L.sz * 0.6 || onAnimal(x, y)) {
      care.drag = { kind: 'sponge', x, y, sx: x, sy: y, moved: false };
      scrub(x, y, 10);
      return;
    }
  }
  const h = findHit(x, y);
  if (h) { h.fn(); return; }
  if (onAnimal(x, y) && !care.night) tickle();
}
function move(x, y) {
  const d = care && care.drag; if (!d) return;
  const dist = Math.hypot(x - d.x, y - d.y);
  d.x = x; d.y = y;
  if (Math.hypot(x - d.sx, y - d.sy) > 12) d.moved = true;
  if (d.kind === 'food') { d.item.x = x + d.ox * 0.3; d.item.y = y + d.oy * 0.3 - 10; }
  else if (d.kind === 'ball') { care.ball.x = x; care.ball.y = y; }
  else if (d.kind === 'sponge') scrub(x, y, dist);
}
function up(x, y) {
  // iOS tillater bare opplesing etter at fingeren er sluppet, så første trykk (som starter talen) skjer her.
  if (scene === 'title') { A.init(); const h = findHit(x, y); if (h) h.fn(); return; }
  const d = care && care.drag; if (!d) return;
  care.drag = null;
  if (d.kind === 'food') {
    const fd = d.item;
    if (!d.moved || onAnimal(x, y) || Math.hypot(x - mouthPos().x, y - mouthPos().y) < 120 * care.lay.s) { fd.state = 'idle'; feed(fd); }
    else fd.state = 'back';
  } else if (d.kind === 'ball') {
    throwBall();
  }
}
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (pointerId !== null && care && care.drag) return;
  pointerId = e.pointerId;
  const p = pos(e); down(p.x, p.y);
});
cv.addEventListener('pointermove', (e) => { if (e.pointerId !== pointerId) return; e.preventDefault(); const p = pos(e); move(p.x, p.y); });
const endPtr = (e) => { if (e.pointerId !== pointerId) return; pointerId = null; const p = pos(e); up(p.x, p.y); };
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
// Eldre iOS godtar bare slutten på et trykk som tillatelse til å starte lyd.
cv.addEventListener('touchend', () => A.init());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- Hovedløkke ----------
let last = performance.now(), saveT = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  T += dt;
  decay(dt, care ? care.id : null);
  for (const a of DP.ANIMALS) {
    blinkT[a.id] = (blinkT[a.id] || 0) - (scene === 'park' ? dt : 0);
    if (Math.random() < dt * 0.35) blinkT[a.id] = 0.14;
  }
  saveT += dt;
  if ((dirtySave && saveT > 1) || saveT > 10) { saveT = 0; save(); }
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  hits = [];
  document.body.classList.toggle('title', scene === 'title');
  updateParts(dt);
  if (scene === 'title') { drawTitle(T); drawParts(); }
  else if (scene === 'park') { drawPark(T); drawParts(); }
  else if (scene === 'care') drawCare(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); A.stopLullaby(); A.stopVoice(); }
  else { decay(Math.min(3 * 3600, (Date.now() - S.last) / 1000), care ? care.id : null); last = performance.now(); if (care && care.night) A.startLullaby(); }
});

// For automatiske tester
DP.game = {
  state: S, get scene() { return scene; }, get care() { return care; },
  goPark, startCare, setMode, setGroup, feed, throwBall, toggleLamp, wake, wearItem, shower, save,
  layout: () => care && care.lay, tap: (x, y) => { down(x, y); up(x, y); }, down, move, up
};
})();
