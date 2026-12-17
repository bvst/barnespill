'use strict';
/* Tegnestua – tegnearket: streker, glitter, stempler, viskelær, speiling og angre.
   Arket har en fast størrelse i piksler og skaleres med CSS, så tegningen tåler at skjermen snus.
   Flere fingre kan tegne samtidig (hver finger får sin egen strek). */
(function () {
const MAX_PIXELS = 2.0e6;   // holder minnebruken nede på nettbrett
const UNDO = 5;
const EMOJI_FONT = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
const PEN = [0.012, 0.028, 0.062], STAMP = [0.08, 0.13, 0.21];

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function freeCanvas(c) { c.width = c.height = 0; }

class Paper {
  // opt: w, h (piksler), bg (farge bak tegningen), tool (delt verktøy-objekt), sym ({ rot, mirror }), onStroke()
  constructor(opt) {
    this.w = opt.w; this.h = opt.h; this.bg = opt.bg || '#ffffff';
    this.tool = opt.tool; this.sym = opt.sym || null; this.onStroke = opt.onStroke || null;
    this.el = document.createElement('div');
    this.el.className = 'paper';
    this.el.style.background = this.bg;
    this.cv = makeCanvas(this.w, this.h);
    this.ctx = this.cv.getContext('2d');
    this.el.appendChild(this.cv);
    this.undoStack = [];
    this.strokes = new Map();
    this.marks = 0;            // antall streker på arket (0 = tomt)
    const down = (e) => {
      if (e.button) return;
      e.preventDefault();
      try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      const p = this.pos(e); this.begin(e.pointerId, p[0], p[1]);
    };
    const move = (e) => {
      if (!this.strokes.has(e.pointerId)) return;
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      for (const ev of (list && list.length ? list : [e])) { const p = this.pos(ev); this.move(e.pointerId, p[0], p[1]); }
    };
    const up = (e) => this.end(e.pointerId);
    this.el.addEventListener('pointerdown', down);
    this.el.addEventListener('pointermove', move);
    this.el.addEventListener('pointerup', up);
    this.el.addEventListener('pointercancel', up);
  }

  // Størrelsen på et nytt ark som fyller plassen (bredde x høyde i CSS-piksler)
  static sizeFor(sw, sh, maxPixels) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = Math.max(50, sw) * dpr, h = Math.max(50, sh) * dpr;
    const k = Math.min(1, Math.sqrt((maxPixels || MAX_PIXELS) / (w * h)));
    return { w: Math.round(w * k), h: Math.round(h * k) };
  }

  // Plasser arket midt i «stage», så stort som mulig
  fit(stage) {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const k = Math.min(sw / this.w, sh / this.h);
    const cw = Math.floor(this.w * k), ch = Math.floor(this.h * k);
    Object.assign(this.el.style, { width: cw + 'px', height: ch + 'px', left: Math.floor((sw - cw) / 2) + 'px', top: Math.floor((sh - ch) / 2) + 'px' });
  }
  // Passer arket dårlig til plassen (skjermen er snudd)?
  misfit(stage) {
    const a = this.w / this.h, b = stage.clientWidth / Math.max(1, stage.clientHeight);
    return Math.abs(Math.log(a / b)) > 0.18;
  }

  pos(e) {
    const r = this.cv.getBoundingClientRect();
    return [(e.clientX - r.left) * this.w / r.width, (e.clientY - r.top) * this.h / r.height];
  }

  // Tegner fn én gang, eller én gang per speilbilde
  each(fn) {
    const c = this.ctx, s = this.sym;
    if (!s) { fn(c); return; }
    const cx = this.w / 2, cy = this.h / 2;
    for (let k = 0; k < s.rot; k++) {
      for (let m = 0; m < (s.mirror ? 2 : 1); m++) {
        c.save(); c.translate(cx, cy); c.rotate(k * 2 * Math.PI / s.rot); if (m) c.scale(-1, 1); c.translate(-cx, -cy);
        fn(c); c.restore();
      }
    }
  }

  color(st) {
    if (st.color !== 'rainbow') return st.color;
    return 'hsl(' + Math.round((st.hue + st.dist / this.m * 420) % 360) + ',95%,55%)';
  }
  get m() { return Math.min(this.w, this.h); }

  begin(id, x, y) {
    if (!this.strokes.size) this.pushUndo();
    const t = this.tool;
    const st = { kind: t.kind, color: t.color, stamp: t.stamp, size: PEN[t.size] * this.m, stampSize: STAMP[t.size] * this.m,
      lx: x, ly: y, mx: x, my: y, dist: 0, lastStamp: 0, hue: Math.random() * 360 };
    this.strokes.set(id, st);
    this.marks++;
    if (st.kind === 'stamp') this.stampAt(st, x, y);
    else if (st.kind === 'glitter') this.glitter(st, x, y, 5);
    else this.segment(st, x, y, x, y, x + 0.01, y + 0.01);
    if (this.onStroke) this.onStroke(st);
  }
  move(id, x, y) {
    const st = this.strokes.get(id); if (!st) return;
    const d = Math.hypot(x - st.lx, y - st.ly);
    if (d < 1.5) return;
    st.dist += d;
    if (st.kind === 'stamp') {
      if (st.dist - st.lastStamp > st.stampSize * 0.85) { st.lastStamp = st.dist; this.stampAt(st, x, y); }
    } else if (st.kind === 'glitter') {
      this.glitter(st, x, y, Math.min(12, Math.ceil(d / (this.m * 0.008))));
    } else {
      const nx = (st.lx + x) / 2, ny = (st.ly + y) / 2;
      this.segment(st, st.mx, st.my, st.lx, st.ly, nx, ny);
      st.mx = nx; st.my = ny;
    }
    st.lx = x; st.ly = y;
  }
  end(id) {
    const st = this.strokes.get(id); if (!st) return;
    if ((st.kind === 'pen' || st.kind === 'eraser') && st.dist > 0) this.segment(st, st.mx, st.my, st.lx, st.ly, st.lx, st.ly);
    this.strokes.delete(id);
  }

  // En myk bit av streken: fra (ax,ay) til (bx,by) med knekkpunkt i (cx,cy)
  segment(st, ax, ay, cx, cy, bx, by) {
    const erase = st.kind === 'eraser', col = erase ? '#000' : this.color(st);
    this.each((c) => {
      c.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
      c.strokeStyle = col; c.lineWidth = erase ? st.size * 2.2 : st.size; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(cx, cy, bx, by); c.stroke();
      c.globalCompositeOperation = 'source-over';
    });
  }
  glitter(st, x, y, n) {
    const parts = [], spread = st.size * 1.3 + this.m * 0.012;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
      const col = Math.random() < 0.18 ? '#ffffff'
        : st.color === 'rainbow' ? 'hsl(' + Math.floor(Math.random() * 360) + ',95%,60%)' : st.color;
      parts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, r: (0.25 + Math.random() * 0.75) * (st.size * 0.28 + this.m * 0.004), col, a: 0.55 + Math.random() * 0.45, star: Math.random() < 0.6 });
    }
    this.each((c) => {
      for (const p of parts) {
        c.globalAlpha = p.a; c.fillStyle = p.col; c.beginPath();
        if (p.star) {
          const r = p.r * 1.6;
          c.moveTo(p.x, p.y - r); c.quadraticCurveTo(p.x, p.y, p.x + r, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y + r);
          c.quadraticCurveTo(p.x, p.y, p.x - r, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y - r);
        } else c.arc(p.x, p.y, p.r, 0, 6.283);
        c.fill();
      }
      c.globalAlpha = 1;
    });
  }
  stampAt(st, x, y) {
    const rot = (Math.random() - 0.5) * 0.5;
    this.each((c) => {
      c.save(); c.translate(x, y); c.rotate(rot);
      c.font = Math.round(st.stampSize) + 'px ' + EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#000'; c.fillText(st.stamp, 0, st.stampSize * 0.06);
      c.restore();
    });
    if (TS.audio) TS.audio.sfx.stamp();
  }

  // ---------- Angre ----------
  pushUndo() {
    let snap = this.undoStack.length >= UNDO ? this.undoStack.shift() : { cv: makeCanvas(this.w, this.h) };
    const c = snap.cv.getContext('2d');
    c.clearRect(0, 0, this.w, this.h); c.drawImage(this.cv, 0, 0);
    snap.marks = this.marks;
    this.undoStack.push(snap);
  }
  canUndo() { return this.undoStack.length > 0; }
  undo() {
    const snap = this.undoStack.pop(); if (!snap) return false;
    this.strokes.clear();
    this.ctx.clearRect(0, 0, this.w, this.h); this.ctx.drawImage(snap.cv, 0, 0);
    this.marks = snap.marks;
    freeCanvas(snap.cv);
    return true;
  }
  // Nytt, blankt ark. Kan angres.
  clear() {
    if (!this.marks) return;
    this.pushUndo(); this.strokes.clear();
    this.ctx.clearRect(0, 0, this.w, this.h); this.marks = 0;
  }
  freeUndo() { for (const s of this.undoStack) freeCanvas(s.cv); this.undoStack = []; }
  destroy() { this.freeUndo(); this.el.remove(); freeCanvas(this.cv); }

  // Ferdig bilde med bakgrunn, lengste side høyst maxSide piksler
  export(maxSide) {
    const k = Math.min(1, (maxSide || 1100) / Math.max(this.w, this.h));
    const out = makeCanvas(Math.round(this.w * k), Math.round(this.h * k)), c = out.getContext('2d');
    c.fillStyle = this.bg; c.fillRect(0, 0, out.width, out.height);
    c.drawImage(this.cv, 0, 0, out.width, out.height);
    return out;
  }
  // Klipper ut det som er tegnet (gjennomsiktig bakgrunn). Gir null hvis arket er tomt.
  cutout(maxSide) {
    const d = this.ctx.getImageData(0, 0, this.w, this.h).data;
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) {
      const row = y * this.w * 4;
      for (let x = 0; x < this.w; x++) {
        if (d[row + x * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    }
    if (x1 < 0 || (x1 - x0) * (y1 - y0) < this.m * this.m * 0.0004) return null;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(1, maxSide / Math.max(bw, bh));
    const out = makeCanvas(Math.max(1, Math.round(bw * k)), Math.max(1, Math.round(bh * k)));
    out.getContext('2d').drawImage(this.cv, x0, y0, bw, bh, 0, 0, out.width, out.height);
    return { canvas: out, frac: Math.max(bw / this.w, bh / this.h) };
  }
}

TS.Paper = Paper;
TS.EMOJI_FONT = EMOJI_FONT;
})();
