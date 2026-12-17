'use strict';
/* Tegnestua – «Prikk til prikk»: trykk på tallene i rekkefølge (eller dra fingeren fra prikk til prikk).
   Hvert tall blir lest opp. Når alle prikkene er bundet sammen, blir figuren til et bilde. */
(function () {
const KEY = 'tegnestua-prikk-v1', TAU = Math.PI * 2;
let stage = null, cv = null, c = null, raf = 0, W = 0, H = 0, dpr = 1;
let idx = 0, next = 0, doneAt = 0, wrongAt = 0, ptr = null, nextBtn = null;
let finished = {};
try { finished = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* */ }

const pic = () => TS.DOTS[idx];
// Plasseringen av tegneflaten (1000 x 1000) på skjermen
function geo() { const s = Math.min(W, H * 0.94) / 1000 * 0.96; return { s, ox: (W - 1000 * s) / 2, oy: (H * 0.94 - 1000 * s) / 2 }; }
function toDesign(e) { const r = cv.getBoundingClientRect(), g = geo(); return [(e.clientX - r.left - g.ox) / g.s, (e.clientY - r.top - g.oy) / g.s]; }
function hitR() { return Math.max(62, 34 / geo().s); }

function start(i) {
  idx = (i + TS.DOTS.length) % TS.DOTS.length; next = 0; doneAt = 0; ptr = null;
  if (nextBtn) nextBtn.classList.remove('pulse');
}
function tryHit(x, y, tap) {
  const p = pic(); if (doneAt || next >= p.pts.length) return;
  const t = p.pts[next], R = hitR();
  if (Math.hypot(x - t[0], y - t[1]) <= R) {
    TS.audio.sfx.note(next); TS.audio.say('n' + (next + 1));
    next++;
    if (next === p.pts.length) finish();
    return;
  }
  if (tap && p.pts.some((q, i) => i > next && Math.hypot(x - q[0], y - q[1]) <= R * 0.8)) { wrongAt = performance.now(); TS.audio.sfx.nope(); }
}
function finish() {
  doneAt = performance.now();
  finished[pic().id] = 1;
  try { localStorage.setItem(KEY, JSON.stringify(finished)); } catch (e) { /* */ }
  const id = pic().id;
  setTimeout(() => {
    if (!doneAt || pic().id !== id) return;
    TS.ui.confetti(); TS.audio.sfx.star(); TS.audio.say('d_' + id);
    if (nextBtn) nextBtn.classList.add('pulse');
  }, 650);
}

function shape(p) { c.beginPath(); p.pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); }
function draw(now) {
  raf = requestAnimationFrame(draw);
  const g = geo(), p = pic(), t = now / 1000;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  // arket
  c.fillStyle = '#fff'; c.beginPath();
  c.moveTo(g.ox + 20, g.oy); c.arcTo(g.ox + 1000 * g.s, g.oy, g.ox + 1000 * g.s, g.oy + 1000 * g.s, 20); c.arcTo(g.ox + 1000 * g.s, g.oy + 1000 * g.s, g.ox, g.oy + 1000 * g.s, 20);
  c.arcTo(g.ox, g.oy + 1000 * g.s, g.ox, g.oy, 20); c.arcTo(g.ox, g.oy, g.ox + 1000 * g.s, g.oy, 20); c.fill();
  // rekken med små merker nederst: ett for hver figur
  const n = TS.DOTS.length, step = Math.min(W / (n + 1), H * 0.05), by = H * 0.97;
  for (let i = 0; i < n; i++) {
    const bx = W / 2 + (i - (n - 1) / 2) * step, r = step * (i === idx ? 0.34 : 0.22);
    c.beginPath(); c.arc(bx, by, r, 0, TAU);
    c.fillStyle = finished[TS.DOTS[i].id] ? '#FFB400' : 'rgba(43,33,64,.22)'; c.fill();
    if (i === idx) { c.lineWidth = 3; c.strokeStyle = '#2b2140'; c.stroke(); }
  }

  c.save(); c.translate(g.ox, g.oy); c.scale(g.s, g.s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (doneAt) {
    const a = Math.min(1, (now - doneAt) / 600), bounce = 1 + Math.sin(Math.min(1, (now - doneAt) / 900) * Math.PI) * 0.05;
    c.translate(500, 500); c.scale(bounce, bounce); c.rotate(Math.sin(t * 2) * 0.012 * a); c.translate(-500, -500);
    shape(p); c.globalAlpha = a; c.fillStyle = p.color; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = TS.INK; c.lineWidth = 14; c.stroke();
    if (a >= 1 || a > 0.3) { c.globalAlpha = a; c.strokeStyle = TS.INK; c.fillStyle = TS.INK; p.deco(c); c.globalAlpha = 1; }
  } else {
    // streker mellom prikkene som er tatt
    if (next > 1) { c.beginPath(); for (let i = 0; i < next; i++) { const q = p.pts[i]; if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.strokeStyle = '#2B63E0'; c.lineWidth = 14; c.stroke(); }
    // strikk fra siste prikk til fingeren
    if (ptr && next > 0) { const q = p.pts[next - 1]; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(ptr[0], ptr[1]); c.strokeStyle = 'rgba(43,99,224,.45)'; c.lineWidth = 12; c.stroke(); }
    const shake = now - wrongAt < 400 ? Math.sin((now - wrongAt) / 400 * Math.PI * 6) * 8 : 0;
    const r0 = Math.max(34, 15 / g.s);
    p.pts.forEach((q, i) => {
      const isNext = i === next, taken = i < next;
      let r = r0;
      if (isNext) {
        r = r0 + 6 + Math.sin(t * 5) * 5;
        c.beginPath(); c.arc(q[0] + shake, q[1], r + 16 + Math.sin(t * 5) * 6, 0, TAU); c.fillStyle = 'rgba(255,200,0,.45)'; c.fill();
      }
      c.beginPath(); c.arc(q[0] + (isNext ? shake : 0), q[1], r, 0, TAU);
      c.fillStyle = taken ? '#2B63E0' : isNext ? '#FFD92E' : '#fff'; c.fill();
      c.lineWidth = 6; c.strokeStyle = TS.INK; c.stroke();
      c.fillStyle = taken ? '#fff' : TS.INK;
      c.font = '800 ' + Math.round(r0 * (isNext ? 1.35 : 1.12)) + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(i + 1), q[0] + (isNext ? shake : 0), q[1] + 3);
    });
  }
  c.restore();
}

function resize() {
  if (!cv) return;
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
}

TS.dotsMode = {
  palette: false,
  get state() { return { idx, next, done: !!doneAt, id: pic().id }; },
  // Hvor en prikk ligger på skjermen (brukes av testen)
  screenPos(i) { const g = geo(), r = cv.getBoundingClientRect(), q = pic().pts[i]; return { x: r.left + g.ox + q[0] * g.s, y: r.top + g.oy + q[1] * g.s }; },
  enter(s) {
    stage = s;
    const U = TS.ui, A = TS.audio;
    nextBtn = U.btn('➡️', 'Neste figur', () => { A.sfx.pop(); start(idx + 1); });
    U.setTools([U.btn('🏠', 'Hjem', () => U.home()), U.btn('⬅️', 'Forrige figur', () => { A.sfx.pop(); start(idx - 1); }), nextBtn,
      U.btn('🔄', 'En gang til', () => { A.sfx.swoosh(); start(idx); })]);
    cv = document.createElement('canvas'); cv.className = 'full';
    c = cv.getContext('2d');
    stage.appendChild(cv); resize();
    cv.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      ptr = toDesign(e); tryHit(ptr[0], ptr[1], true);
    });
    cv.addEventListener('pointermove', (e) => { if (!ptr) return; ptr = toDesign(e); tryHit(ptr[0], ptr[1], false); });
    const up = () => { ptr = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    if (doneAt) start(idx + 1);
    raf = requestAnimationFrame(draw);
    A.say('mode_prikk');
  },
  leave() { cancelAnimationFrame(raf); stage.innerHTML = ''; cv = null; nextBtn = null; ptr = null; },
  resize
};
})();
