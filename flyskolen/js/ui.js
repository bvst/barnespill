'use strict';
/* Flyskolen – felles: lerret, trykk og dra (flere fingre), knapper, partikler, lagring og scener. */
(function () {
const { ell, rr, TAU } = FLY.art;
const A = FLY.audio;
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Lagring ----------
const KEY = 'flyskolen_v1';
function load() {
  const S = { built: {}, stars: {}, muted: false };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.built && s.stars) Object.assign(S, s); } catch (e) { /* ingen lagring */ }
  return S;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(FLY.S)); } catch (e) { /* privat modus */ } }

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
// Trykkbart område. opt.down: kalles straks fingeren treffer (for å dra). opt.move: mens fingeren flytter seg. opt.tap: når fingeren slipper.
function hitRect(x, y, w, h, opt) { hits.push(Object.assign({ x, y, w, h }, opt)); }
function isPressed(id) { if (!id) return false; for (const p of presses.values()) if (p.hit && p.hit.id === id) return true; return false; }
// Rund eller avrundet knapp med en tegning på. opt.pulse: knappen vokser og krymper for å vise «trykk her».
function button(x, y, w, h, opt) {
  opt = opt || {};
  const r = opt.r != null ? opt.r : Math.min(w, h) * 0.3;
  const dy = isPressed(opt.id) ? h * 0.05 : 0;
  const k = opt.pulse ? 1 + Math.sin(T * 6) * 0.06 : 1;
  c.save();
  c.translate(x + w / 2, y + h / 2); c.scale(k, k); c.translate(-w / 2, -h / 2);
  if (opt.pulse) { c.fillStyle = 'rgba(255,220,60,' + (0.35 + 0.25 * Math.sin(T * 6)) + ')'; rr(c, -h * 0.09, -h * 0.09, w + h * 0.18, h * 1.24, r * 1.25); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, 0, h * 0.07, w, h, r); c.fill();
  c.fillStyle = opt.bg || '#FFFAF0'; rr(c, 0, dy, w, h, r); c.fill();
  c.strokeStyle = opt.ring || 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(2, h * (opt.active ? 0.08 : 0.045)); rr(c, 1, dy + 1, w - 2, h - 2, r); c.stroke();
  if (opt.draw) { c.globalAlpha = opt.dim ? 0.35 : 1; opt.draw(w / 2, h / 2 + dy, Math.min(w, h)); }
  c.restore();
  if (opt.tap || opt.down) hitRect(x, y, w, h + h * 0.07, opt);
}

// ---------- Partikler ----------
let parts = [];
function addPart(p) { parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 10, rot: 0, vr: 0 }, p)); }
function burst(type, x, y, n, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(opt.min || 40, opt.max || 180);
    addPart({ type, x, y, vx: Math.cos(a) * sp + (opt.vx || 0), vy: Math.sin(a) * sp - (opt.up || 0), g: opt.g != null ? opt.g : 200,
      life: rnd(0.6, 1.2) * (opt.life || 1), size: rnd(0.7, 1.2) * (opt.size || 10), rot: rnd(0, TAU), vr: rnd(-6, 6),
      col: opt.cols ? opt.cols[i % opt.cols.length] : opt.col });
  }
}
const CONFETTI = ['#E8443A', '#FFD23F', '#3BB273', '#2F6FD0', '#FF8A2A', '#C16BD8'];
function confetti(n) { for (let i = 0; i < n; i++) addPart({ type: 'confetti', x: rnd(0, V.W), y: rnd(-V.H * 0.3, 0), vx: rnd(-40, 40), vy: rnd(80, 260), g: 120, life: rnd(1.8, 3), size: rnd(10, 18), rot: rnd(0, TAU), vr: rnd(-8, 8), col: CONFETTI[i % CONFETTI.length] }); }
function starPath(x, y, r, pts) {
  pts = pts || 5; c.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
}
function star(x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  c.fillStyle = '#FFD23F'; c.strokeStyle = '#E79A00'; c.lineWidth = Math.max(1.5, r * 0.12); c.lineJoin = 'round';
  starPath(0, 0, r); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -r * 0.2, -r * 0.2, r * 0.18, r * 0.12, -0.6); c.fill();
  c.restore();
}
function updateParts(dt) {
  for (const p of parts) {
    p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  parts = parts.filter((p) => p.age < p.life);
}
function drawParts(filter) {
  for (const p of parts) {
    if (filter && !filter(p)) continue;
    const k = p.age / p.life, a = k > 0.7 ? (1 - k) / 0.3 : 1;
    c.save(); c.globalAlpha = clamp(a, 0, 1);
    if (p.type === 'smoke') { c.globalAlpha = clamp((p.alpha || 0.7) * (1 - k), 0, 1); c.fillStyle = p.col || '#FFF'; ell(c, p.x, p.y, p.size * (1 + k * 1.5), p.size * (1 + k * 1.5)); c.fill(); }
    else if (p.type === 'star') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col || '#FFD23F'; starPath(0, 0, p.size); c.fill(); }
    else if (p.type === 'confetti') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
    else if (p.type === 'dust') { c.fillStyle = p.col || 'rgba(200,190,170,.8)'; ell(c, p.x, p.y, p.size / 2, p.size / 2); c.fill(); }
    else if (p.type === 'ring') { c.globalAlpha = clamp(1 - k, 0, 1); c.strokeStyle = p.col || '#fff'; c.lineWidth = p.size * (1 - k) + 1; ell(c, p.x, p.y, p.r0 * (0.3 + k), p.r0 * (0.6 + k * 2.4)); c.stroke(); }
    c.restore();
  }
}

// ---------- Scener ----------
const scenes = {};
let scene = null, sceneName = '';
function go(name, arg) {
  if (scene && scene.leave) scene.leave();
  sceneName = name; scene = scenes[name];
  hits = []; parts = []; presses.clear();
  if (scene.enter) scene.enter(arg);
  document.body.classList.toggle('title', name === 'home');
}

// ---------- Trykk (hver finger for seg, så man kan gi gass og styre samtidig) ----------
const presses = new Map();   // pointerId -> { x, y, sx, sy, hit, moved }
function hitAt(x, y) {
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
cv.addEventListener('pointerdown', (e) => {
  A.init();
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ }
  const x = e.clientX, y = e.clientY;
  const h = hitAt(x, y);
  presses.set(e.pointerId, { x, y, sx: x, sy: y, hit: h, moved: false });
  if (h) { if (h.down) h.down(x, y); return; }
  if (scene && scene.down) scene.down(x, y, e.pointerId);
});
cv.addEventListener('pointermove', (e) => {
  const p = presses.get(e.pointerId);
  if (!p) return;
  const x = e.clientX, y = e.clientY;
  p.x = x; p.y = y;
  if (Math.hypot(x - p.sx, y - p.sy) > 12) p.moved = true;
  if (p.hit) { if (p.hit.move) p.hit.move(x, y); return; }
  if (scene && scene.move) scene.move(x, y, e.pointerId);
});
function endPress(e, cancel) {
  const p = presses.get(e.pointerId);
  if (!p) return;
  presses.delete(e.pointerId);
  const x = e.clientX, y = e.clientY;
  if (p.hit) {
    if (p.hit.up) p.hit.up(x, y, p.moved);
    else if (!cancel && p.hit.tap && (!p.moved || hitAt(x, y) === p.hit || (x >= p.hit.x && x <= p.hit.x + p.hit.w && y >= p.hit.y && y <= p.hit.y + p.hit.h))) p.hit.tap(x, y);
    return;
  }
  if (scene && scene.up) scene.up(x, y, p.moved, cancel, e.pointerId);
}
cv.addEventListener('pointerup', (e) => endPress(e, false));
cv.addEventListener('pointercancel', (e) => endPress(e, true));
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Hovedløkka ----------
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * FLY.ui.timeScale; last = now; T += dt;
  c.setTransform(V.DPR, 0, 0, V.DPR, 0, 0);
  hits = [];
  if (scene) scene.draw(T, dt);
  updateParts(dt);
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.engineStop(); A.stopVoice(); } });

function start(first) { FLY.S = load(); A.setMuted(!!FLY.S.muted); go(first); requestAnimationFrame((n) => { last = n; frame(n); }); }

FLY.ui = {
  timeScale: 1, c, V, FONT, clamp, lerp, ease, rnd, text, button, hitRect, addPart, burst, confetti, drawParts, starPath, star, scenes, go, start, save,
  hit: (id) => { const h = hits.find((q) => q.id === id); return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2 } : null; },
  get scene() { return sceneName; }, get T() { return T; }, partsCount: () => parts.length
};
})();
