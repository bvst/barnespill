'use strict';
/* Togbyggeren – felles: lerret, trykk og dra, knapper, partikler, lagring og scener. */
(function () {
const { ell, rr, TAU } = TB.art;
const A = TB.audio;
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Lagring ----------
const KEY = 'togbyggeren_v1';
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.board && s.trains) return s; } catch (e) { /* ingen lagring */ }
  return null;
}
let saveTimer = 0;
function save(now) {
  if (now) { saveTimer = 0; try { localStorage.setItem(KEY, JSON.stringify(TB.S)); } catch (e) { /* privat modus */ } }
  else saveTimer = saveTimer || 1.5;
}

// ---------- Lerret ----------
const cv = document.getElementById('game');
const c = cv.getContext('2d');
const V = { W: 0, H: 0, DPR: 1, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
const probe = document.getElementById('safe');
function resize() {
  V.DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  V.W = window.innerWidth; V.H = window.innerHeight;
  cv.width = Math.round(V.W * V.DPR); cv.height = Math.round(V.H * V.DPR);
  const cs = getComputedStyle(probe);
  V.safe.top = parseFloat(cs.paddingTop) || 0; V.safe.right = parseFloat(cs.paddingRight) || 0;
  V.safe.bottom = parseFloat(cs.paddingBottom) || 0; V.safe.left = parseFloat(cs.paddingLeft) || 0;
  V.gen = (V.gen || 0) + 1;
}
window.addEventListener('resize', resize);
resize();

// ---------- Tekst og knapper ----------
function text(str, x, y, size, col, opt) {
  opt = opt || {};
  c.font = (opt.weight || 900) + ' ' + Math.round(size) + 'px ' + FONT;
  c.textAlign = opt.align || 'center'; c.textBaseline = 'middle';
  if (opt.stroke) { c.lineWidth = size * 0.2; c.strokeStyle = opt.stroke; c.lineJoin = 'round'; c.strokeText(str, x, y); }
  c.fillStyle = col; c.fillText(str, x, y);
}
let hits = [];
// Trykkbart område (rektangel). opt.down: kalles straks fingeren treffer (for å dra). opt.tap: kalles når fingeren slipper.
function hitRect(x, y, w, h, opt) { hits.push(Object.assign({ x, y, w, h }, opt)); }
function button(x, y, w, h, opt) {
  opt = opt || {};
  const r = opt.r != null ? opt.r : Math.min(w, h) * 0.28;
  const pressed = press && press.hit && press.hit.id === opt.id && opt.id;
  const dy = pressed ? h * 0.04 : 0;
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, x, y + h * 0.06, w, h, r); c.fill();
  c.fillStyle = opt.bg || '#FFFAF0'; rr(c, x, y + dy, w, h, r); c.fill();
  if (opt.active) { c.strokeStyle = opt.ring || '#FF8A2A'; c.lineWidth = Math.max(3, h * 0.07); rr(c, x + 1, y + dy + 1, w - 2, h - 2, r); c.stroke(); }
  if (opt.draw) { c.save(); c.globalAlpha = opt.dim ? 0.35 : 1; opt.draw(x + w / 2, y + h / 2 + dy, Math.min(w, h)); c.restore(); }
  if (opt.tap || opt.down || opt.hold) hitRect(x, y, w, h + h * 0.06, opt);
}

// ---------- Partikler ----------
let parts = [];
function addPart(p) { parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 10, rot: 0, vr: 0 }, p)); }
function burst(type, x, y, n, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(opt.min || 40, opt.max || 180);
    addPart({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 0), g: opt.g != null ? opt.g : 200,
      life: rnd(0.6, 1.2) * (opt.life || 1), size: rnd(0.7, 1.2) * (opt.size || 10), rot: rnd(0, TAU), vr: rnd(-6, 6),
      col: opt.cols ? opt.cols[i % opt.cols.length] : opt.col });
  }
}
function starPath(x, y, r, pts) {
  pts = pts || 5; c.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
}
function updateParts(dt) {
  for (const p of parts) {
    p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.type === 'smoke') { p.vx *= 0.97; p.vy *= 0.97; }
    if (p.type === 'fly' && p.age >= p.life && p.onEnd) { p.onEnd(); p.onEnd = null; }
  }
  parts = parts.filter((p) => p.age < p.life);
}
function drawParts(filter) {
  for (const p of parts) {
    if (filter && !filter(p)) continue;
    const k = p.age / p.life, a = k > 0.7 ? (1 - k) / 0.3 : 1;
    c.save(); c.globalAlpha = clamp(a, 0, 1);
    if (p.type === 'smoke') { c.globalAlpha = clamp(0.75 * (1 - k), 0, 1); c.fillStyle = p.col || '#EEE'; ell(c, p.x, p.y, p.size * (1 + k * 1.5), p.size * (1 + k * 1.5)); c.fill(); }
    else if (p.type === 'star') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col || '#FFD23F'; starPath(0, 0, p.size); c.fill(); }
    else if (p.type === 'confetti') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
    else if (p.type === 'dust') { c.fillStyle = p.col || 'rgba(200,170,120,.8)'; ell(c, p.x, p.y, p.size / 2, p.size / 2); c.fill(); }
    else if (p.type === 'fly') {
      const e = ease(k);
      const x = lerp(p.x0, p.x1, e), y = lerp(p.y0, p.y1, e) - Math.sin(e * Math.PI) * (p.arc || 60);
      c.globalAlpha = 1;
      TB.art.drawCargoIcon(c, p.cargo, x, y, p.size);
    }
    c.restore();
  }
}

// ---------- Scener ----------
const scenes = {};
let scene = null, sceneName = '';
function go(name, arg) {
  if (scene && scene.leave) scene.leave();
  sceneName = name; scene = scenes[name];
  hits = []; parts = [];
  if (scene.enter) scene.enter(arg);
  document.body.classList.toggle('title', name === 'title');
}

// ---------- Trykk ----------
let press = null;   // { id, x, y, sx, sy, hit, moved, t }
function hitAt(x, y) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
function insideHit(h, x, y, pad) {
  return x >= h.x - pad && x <= h.x + h.w + pad && y >= h.y - pad && y <= h.y + h.h + pad;
}
cv.addEventListener('pointerdown', (e) => {
  A.init();
  if (press && press.id !== e.pointerId) return;   // bare én finger om gangen
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ }
  const x = e.clientX, y = e.clientY;
  const h = hitAt(x, y);
  press = { id: e.pointerId, x, y, sx: x, sy: y, hit: h, moved: false, t: performance.now() };
  if (h) { if (h.down) h.down(x, y); if (h.hold) press.holdStart = performance.now(); return; }
  if (scene && scene.down) scene.down(x, y);
});
// Eldre iOS godtar bare slutten på et trykk som tillatelse til å starte lyd og tale.
cv.addEventListener('touchend', () => A.init());
cv.addEventListener('pointermove', (e) => {
  if (!press || press.id !== e.pointerId) return;
  const x = e.clientX, y = e.clientY;
  press.x = x; press.y = y;
  if (Math.hypot(x - press.sx, y - press.sy) > 12) press.moved = true;
  if (press.hit) { if (press.hit.move) press.hit.move(x, y); return; }
  if (scene && scene.move) scene.move(x, y);
});
function endPress(e, cancel) {
  if (!press || press.id !== e.pointerId) return;
  const p = press; press = null;
  const x = e.clientX, y = e.clientY;
  if (p.hit) {
    if (p.hit.up) p.hit.up(x, y, p.moved);
    else if (!cancel && p.hit.tap && !p.moved) p.hit.tap(x, y);
    // fingeren har sklidd litt: trykket gjelder fortsatt hvis den slippes på (eller like ved) samme knapp
    else if (!cancel && p.hit.tap && p.moved && insideHit(p.hit, x, y, 14)) p.hit.tap(x, y);
    return;
  }
  if (scene && scene.up) scene.up(x, y, p.moved, cancel);
}
cv.addEventListener('pointerup', (e) => endPress(e, false));
cv.addEventListener('pointercancel', (e) => endPress(e, true));
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Hovedløkka ----------
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * TB.ui.timeScale; last = now; T += dt;
  c.setTransform(V.DPR, 0, 0, V.DPR, 0, 0);
  hits = [];
  if (scene) scene.draw(T, dt);
  updateParts(dt);
  if (press && press.hit && press.hit.hold && press.holdStart) {
    const k = (performance.now() - press.holdStart) / 1000 / press.hit.hold.secs;
    press.hit.hold.progress = k;
    if (k >= 1) { press.hit.hold.fn(); press.holdStart = 0; press.hit.hold.progress = 0; }
  }
  if (saveTimer) { saveTimer -= dt; if (saveTimer <= 0) save(true); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && TB.S) save(true); });
window.addEventListener('pagehide', () => { if (TB.S) save(true); });

function start(first) { go(first); requestAnimationFrame((n) => { last = n; frame(n); }); }

TB.ui = {
  timeScale: 1, c, V, FONT, clamp, lerp, ease, rnd, text, button, hitRect, addPart, burst, drawParts, starPath, scenes, go, start, save, load,
  get press() { return press; }, get scene() { return sceneName; }, get T() { return T; }, partsCount: () => parts.length
};
})();
