'use strict';
/* Tegnestua – «Fargelegg»: trykk på et felt for å fylle det, eller tegn med fingeren.
   Fargen holder seg alltid innenfor feltet man startet i, så det blir pent også for små hender.
   Alt som gjøres lagres som en liste med steg (ops), så «angre» bare tegner bildet på nytt uten det siste steget. */
(function () {
const SIZE = 1200, K = SIZE / 1000;
const BRUSH = [20, 42, 84];
const tool = { color: '#F4433A', size: 1, kind: 'pen' };
const state = {};            // bilde-id -> { ops: [], done: bool }
let stage = null, pic = null, el = null, paintCv = null, pc = null, lineCv = null, toldHow = false;
const active = new Map();
const B = {};

function st(p) { return state[p.id] || (state[p.id] = { ops: [], done: false }); }

function withClip(c, p, r, fn) {
  c.save();
  if (r > 0) c.clip(p.regions[r].path);
  for (let j = Math.max(1, r + 1); j < p.regions.length; j++) c.clip(p.regions[j].inv, 'evenodd');
  fn();
  c.restore();
}
function hue(op, k) { return 'hsl(' + Math.round((op.hue + k * 7) % 360) + ',95%,55%)'; }
// Tegner bit nummer k av en strek (k = 1 er første bit). k = pts/2 er den siste lille halen.
function strokePart(c, op, k) {
  const p = op.pts, n = p.length / 2;
  c.strokeStyle = op.color === 'rainbow' ? hue(op, k) : op.color;
  c.lineWidth = op.w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  if (n === 1) { c.moveTo(p[0], p[1]); c.lineTo(p[0] + 0.01, p[1] + 0.01); c.stroke(); return; }
  const mid = (i) => [(p[i * 2 - 2] + p[i * 2]) / 2, (p[i * 2 - 1] + p[i * 2 + 1]) / 2];
  if (k >= n) { const m = mid(n - 1); c.moveTo(m[0], m[1]); c.lineTo(p[n * 2 - 2], p[n * 2 - 1]); c.stroke(); return; }
  const a = k === 1 ? [p[0], p[1]] : mid(k - 1), b = mid(k);
  c.moveTo(a[0], a[1]); c.quadraticCurveTo(p[k * 2 - 2], p[k * 2 - 1], b[0], b[1]); c.stroke();
}
function drawOp(c, p, op) {
  if (op.t === 'c') { c.clearRect(0, 0, 1000, 1000); return; }
  withClip(c, p, op.r, () => {
    if (op.t === 'f') {
      if (op.color === 'rainbow') {
        const g = c.createLinearGradient(0, 0, 1000, 1000);
        for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, 'hsl(' + Math.round((op.hue + i * 60) % 360) + ',95%,60%)');
        c.fillStyle = g;
      } else c.fillStyle = op.color;
      c.fillRect(0, 0, 1000, 1000);
    } else {
      const n = op.pts.length / 2;
      for (let k = 1; k <= n; k++) strokePart(c, op, k);
    }
  });
}
function replay(c, p) { c.clearRect(0, 0, 1000, 1000); for (const op of st(p).ops) drawOp(c, p, op); }

function hit(x, y) {
  for (let j = pic.regions.length - 1; j >= 1; j--) if (pc.isPointInPath(pic.regions[j].path, x * K, y * K)) return j;
  return 0;
}
function pos(e) { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) * 1000 / r.width, (e.clientY - r.top) * 1000 / r.height]; }

function checkDone() {
  const s = st(pic); if (s.done) return;
  const seen = new Set();
  for (const op of s.ops) { if (op.t === 'c') seen.clear(); else if (op.r > 0) seen.add(op.r); }
  if (seen.size >= pic.regions.length - 1) { s.done = true; setTimeout(() => TS.ui.cheer(), 250); }
}

function down(e) {
  if (e.button) return;
  e.preventDefault();
  try { el.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  const p = pos(e);
  active.set(e.pointerId, { r: hit(p[0], p[1]), x0: p[0], y0: p[1], op: null, color: tool.color, w: BRUSH[tool.size], hue: Math.random() * 360 });
}
function move(e) {
  const a = active.get(e.pointerId); if (!a) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
  for (const ev of (list && list.length ? list : [e])) {
    const p = pos(ev);
    if (!a.op) {
      if (Math.hypot(p[0] - a.x0, p[1] - a.y0) < 16) continue;
      a.op = { t: 's', r: a.r, color: a.color, w: a.w, hue: a.hue, pts: [a.x0, a.y0] };
      st(pic).ops.push(a.op);
    }
    const q = a.op.pts, n = q.length;
    if (Math.hypot(p[0] - q[n - 2], p[1] - q[n - 1]) < 3) continue;
    q.push(Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10);
    withClip(pc, pic, a.r, () => strokePart(pc, a.op, q.length / 2 - 1));
  }
}
function up(e) {
  const a = active.get(e.pointerId); if (!a) return;
  active.delete(e.pointerId);
  if (a.op) withClip(pc, pic, a.r, () => strokePart(pc, a.op, a.op.pts.length / 2));
  else if (e.type === 'pointerup') {
    const op = { t: 'f', r: a.r, color: a.color, hue: a.hue };
    st(pic).ops.push(op); drawOp(pc, pic, op); TS.audio.sfx.fill();
  }
  checkDone();
}

function fit() {
  if (!el) return;
  const s = Math.floor(Math.min(stage.clientWidth, stage.clientHeight));
  Object.assign(el.style, { width: s + 'px', height: s + 'px', left: Math.floor((stage.clientWidth - s) / 2) + 'px', top: Math.floor((stage.clientHeight - s) / 2) + 'px' });
}

function exportCanvas(p, size) {
  const out = document.createElement('canvas'); out.width = out.height = size;
  const c = out.getContext('2d'), k = size / 1000;
  c.fillStyle = '#fff'; c.fillRect(0, 0, size, size);
  c.save(); c.scale(k, k); for (const op of st(p).ops) { if (op.t === 'c') { c.fillStyle = '#fff'; c.fillRect(0, 0, 1000, 1000); } else drawOp(c, p, op); } c.restore();
  // Strekene må ligge på et eget lag, siden de visker ut innsiden av feltene mens de tegnes
  const lines = document.createElement('canvas'); lines.width = lines.height = size;
  TS.drawOutline(lines.getContext('2d'), p, k);
  c.drawImage(lines, 0, 0);
  lines.width = lines.height = 0;
  return out;
}

function refresh() { for (let i = 0; i < 3; i++) B['s' + i].classList.toggle('on', tool.size === i); }

function openPicture(p) {
  const U = TS.ui, A = TS.audio;
  pic = p; active.clear();
  stage.innerHTML = '';
  const list = [U.btn('🏠', 'Hjem', () => U.home()), U.btn('🖼️', 'Velg et annet bilde', () => { A.sfx.tap(); openPicker(); })];
  ['Tynn', 'Middels', 'Tykk'].forEach((label, i) => {
    B['s' + i] = U.btn('', label, () => { tool.size = i; A.sfx.tap(); refresh(); });
    B['s' + i].innerHTML = '<i class="dot d' + i + '"></i>';
    list.push(B['s' + i]);
  });
  list.push(U.btn('↩️', 'Angre', () => { if (st(pic).ops.pop()) { replay(pc, pic); A.sfx.undo(); } else A.sfx.nope(); }));
  list.push(U.btn('🗑️', 'Begynn på nytt', () => {
    const ops = st(pic).ops;
    if (ops.length && ops[ops.length - 1].t !== 'c') { ops.push({ t: 'c' }); replay(pc, pic); A.sfx.swoosh(); } else A.sfx.nope();
  }));
  list.push(U.btn('✅', 'Ferdig – lagre i Mine tegninger', () => {
    const ops = st(pic).ops;
    if (!ops.length || ops[ops.length - 1].t === 'c') { A.sfx.nope(); A.say('empty'); return; }
    TS.gallery.add(exportCanvas(pic, 1000)); U.saved();
  }, 'save'));
  U.setTools(list); U.showPalette(true); refresh();

  el = document.createElement('div'); el.className = 'paper'; el.style.background = '#fff';
  paintCv = document.createElement('canvas'); paintCv.width = paintCv.height = SIZE;
  lineCv = document.createElement('canvas'); lineCv.width = lineCv.height = SIZE;
  pc = paintCv.getContext('2d'); pc.scale(K, K);
  TS.drawOutline(lineCv.getContext('2d'), pic, K);
  el.appendChild(paintCv); el.appendChild(lineCv);
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  stage.appendChild(el); fit();
  replay(pc, pic);
  if (!toldHow) { toldHow = true; A.say('farge_go'); }
}

function openPicker() {
  pic = null; el = null;
  TS.ui.setTools([TS.ui.btn('🏠', 'Hjem', () => TS.ui.home())]);
  TS.ui.showPalette(false);
  stage.innerHTML = '';
  const grid = document.createElement('div'); grid.className = 'picker';
  for (const p of TS.PICTURES) {
    const b = document.createElement('button'); b.dataset.pic = p.id; b.setAttribute('aria-label', p.id);
    const cv = exportCanvas(p, 300);
    b.appendChild(cv);
    b.addEventListener('click', () => { TS.audio.sfx.pop(); openPicture(p); });
    grid.appendChild(b);
  }
  stage.appendChild(grid);
}

TS.colorMode = {
  get palette() { return !!pic; },
  tool,
  get pic() { return pic; }, state,
  open(id) { openPicture(TS.PICTURES.find((p) => p.id === id)); },
  enter(s) {
    stage = s;
    if (pic) openPicture(pic); else { openPicker(); TS.audio.say('mode_farge'); }
  },
  leave() { active.clear(); stage.innerHTML = ''; el = null; },
  resize() { fit(); },
  onColor() { refresh(); }
};
})();
