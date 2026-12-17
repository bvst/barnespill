'use strict';
/* Klossebyggeren – byggeplata (hvor klossene står) og tegningen av den sett på skrå.
   Hver kloss deles i små celler (1 knott x 1 knott x 1 plate). Cellene tegnes bakfra og framover,
   så det som står foran, alltid dekker det som står bak. */
(function () {
const N = KB.N, H = KB.H;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const PIECE = {}; KB.PIECES.forEach((p) => { PIECE[p.id] = p; });
const COLOR = {}; KB.COLORS.forEach((c) => { COLOR[c.id] = c; });
const R2 = Math.SQRT2;

// ---------- Farger ----------
function mix(hex, to, k) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
const shadeCache = {};
function shadesOf(hex, alpha) {
  const key = hex + (alpha || '');
  if (shadeCache[key]) return shadeCache[key];
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  const S = {
    hex, a: alpha || 1,
    top: mix(hex, '#FFFFFF', 0.16), left: hex, right: mix(hex, '#000000', 0.17),
    slopeR: mix(hex, '#000000', 0.06), slopeL: mix(hex, '#FFFFFF', 0.08),
    dark: mix(hex, '#000000', 0.32),
    line: lum < 0.25 ? mix(hex, '#FFFFFF', 0.3) : mix(hex, '#000000', 0.42)
  };
  return (shadeCache[key] = S);
}
function shades(colorId) { const c = COLOR[colorId] || COLOR.red; return shadesOf(c.hex, c.a); }
const BAD = shadesOf('#FF3B30');

// ---------- Klossenes celler ----------
function pieceCells(p) {
  if (p._cells) return p._cells;
  const cells = [];
  const put = (i, j, k, o) => cells.push(Object.assign({ i, j, k, kind: 'box', stud: false }, o));
  for (let k = 0; k < p.h; k++) for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) {
    const top = k === p.h - 1;
    if (p.kind === 'box') put(i, j, k, { stud: top && p.studs });
    else if (p.kind === 'slope') { if (j === 0) put(i, j, k, { stud: top }); else put(i, j, k, { kind: 'wedge', wd: 1, wk: k, wn: p.h }); }
    else if (p.kind === 'slope1') put(i, j, k, { kind: 'wedge', wd: 1, wk: k, wn: p.h });
    else if (p.kind === 'ridge') put(i, j, k, { kind: 'wedge', wd: j === 0 ? 3 : 1, wk: k, wn: p.h });
    else if (p.kind === 'round') put(i, j, k, { kind: 'cyl', r0: 0.46, r1: 0.46, stud: top });
    else if (p.kind === 'cone') put(i, j, k, { kind: 'cyl', r0: 0.46 - 0.26 * k / p.h, r1: 0.46 - 0.26 * (k + 1) / p.h, stud: top });
    else if (p.kind === 'arch') { if (i === 0 || i === p.w - 1 || k >= p.h - (p.h > 3 ? 3 : 1)) put(i, j, k, { stud: top }); }
    else if (p.kind === 'wheels') { if (i === 0 || i === p.w - 1) put(i, j, k, { kind: 'art' }); else put(i, j, k, { kind: k === 0 ? 'none' : 'box', stud: top }); }
    else if (p.kind === 'fig') put(i, j, k, { kind: 'art' });
  }
  p._map = {};
  for (const c of cells) p._map[c.i + p.w * (c.j + p.d * c.k)] = c;
  return (p._cells = cells);
}
function cellAt(p, i, j, k) { if (i < 0 || j < 0 || k < 0 || i >= p.w || j >= p.d || k >= p.h) return null; pieceCells(p); return p._map[i + p.w * (j + p.d * k)] || null; }
const sizeOf = (p, r) => (r % 2 ? [p.d, p.w] : [p.w, p.d]);
// celle i klossen -> celle på plata
function toWorld(p, b, i, j) {
  switch (b.r & 3) {
    case 0: return [b.x + i, b.y + j];
    case 1: return [b.x + p.d - 1 - j, b.y + i];
    case 2: return [b.x + p.w - 1 - i, b.y + p.d - 1 - j];
    default: return [b.x + j, b.y + p.w - 1 - i];
  }
}

// ---------- Byggeplata ----------
class World {
  constructor() { this.bricks = new Map(); this.grid = new Int32Array(N * N * H); this.kind = new Uint8Array(N * N * H); this.nextId = 1; this.version = 0; }
  at(x, y, z) { if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= H) return 0; return this.grid[x + N * (y + N * z)]; }
  solid(x, y, z) { if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= H) return false; return this.kind[x + N * (y + N * z)] === 1; }
  each(b, fn) { const p = PIECE[b.t]; for (const c of pieceCells(p)) { const w = toWorld(p, b, c.i, c.j); fn(w[0], w[1], b.z + c.k, c); } }
  fits(b) {
    let ok = true;
    this.each(b, (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= H || this.grid[x + N * (y + N * z)]) ok = false; });
    return ok;
  }
  supported(b) {
    if (b.z === 0) return true;
    let ok = false;
    this.each(b, (x, y, z) => { if (this.at(x, y, z - 1) && this.at(x, y, z - 1) !== b.id) ok = true; });
    return ok;
  }
  add(b) {
    if (!b.id) b.id = this.nextId++; else this.nextId = Math.max(this.nextId, b.id + 1);
    const opaque = !(COLOR[b.c] && COLOR[b.c].a);
    this.each(b, (x, y, z, c) => { const q = x + N * (y + N * z); this.grid[q] = b.id; this.kind[q] = c.kind === 'box' && opaque ? 1 : 2; });
    this.bricks.set(b.id, b); this.version++;
    return b;
  }
  remove(id) {
    const b = this.bricks.get(id); if (!b) return null;
    this.each(b, (x, y, z) => { const q = x + N * (y + N * z); this.grid[q] = 0; this.kind[q] = 0; });
    this.bricks.delete(id); this.version++;
    return b;
  }
  recolor(id, c) { const b = this.remove(id); if (b) { b.c = c; this.add(b); } }
  clear() { this.bricks.clear(); this.grid.fill(0); this.kind.fill(0); this.version++; }
  // Hvor havner klossen når fingeren peker på rute (cx, cy) i høyde zr? Den legger seg på det som står der, eller oppå det som er i veien.
  rest(t, r, cx, cy, zr) {
    const p = PIECE[t], s = sizeOf(p, r);
    const x = Math.max(0, Math.min(N - s[0], cx - ((s[0] - 1) >> 1))), y = Math.max(0, Math.min(N - s[1], cy - ((s[1] - 1) >> 1)));
    const ax = Math.max(x, Math.min(x + s[0] - 1, cx)), ay = Math.max(y, Math.min(y + s[1] - 1, cy));
    let z0 = Math.min(zr, H);
    while (z0 > 0 && !this.at(ax, ay, z0 - 1)) z0--;
    const b = { t, r, x, y, z: z0 };
    let first = -1;
    for (let z = z0; z + p.h <= H; z++) {
      b.z = z;
      if (!this.fits(b)) continue;
      if (this.supported(b)) return { x, y, z, ok: true };
      if (first < 0) first = z;
    }
    if (first >= 0) return { x, y, z: first, ok: true };
    return { x, y, z: Math.min(z0, H - p.h), ok: false };
  }
  // Slipp klossen rett ned ovenfra (brukes av byggeboka)
  drop(t, r, x, y) {
    const p = PIECE[t], s = sizeOf(p, r);
    let z0 = 0;
    for (let i = 0; i < s[0]; i++) for (let j = 0; j < s[1]; j++) { let z = H; while (z > 0 && !this.at(x + i, y + j, z - 1)) z--; z0 = Math.max(z0, z); }
    return z0;
  }
  toJSON() { return [...this.bricks.values()].map((b) => [b.t, b.c, b.x, b.y, b.z, b.r]); }
  load(arr) {
    this.clear(); this.nextId = 1;
    for (const a of arr || []) { const b = { t: a[0], c: a[1], x: a[2], y: a[3], z: a[4], r: a[5] || 0 }; if (PIECE[b.t] && this.fits(b)) this.add(b); }
    return this;
  }
}

// ---------- Visning ----------
// v: hvilken kant vi ser fra (0–3). (ox, oy): hvor hjørnet lengst bak havner på skjermen. TW: halv bredde av en rute.
function makeView(v, ox, oy, TW) { return { v: v & 3, ox, oy, TW, TH: TW / 2, PH: TW * 0.49 }; }
function w2v(v, x, y) { switch (v) { case 0: return [x, y]; case 1: return [N - 1 - y, x]; case 2: return [N - 1 - x, N - 1 - y]; default: return [y, N - 1 - x]; } }
function v2w(v, x, y) { switch (v) { case 0: return [x, y]; case 1: return [y, N - 1 - x]; case 2: return [N - 1 - x, N - 1 - y]; default: return [N - 1 - y, x]; } }
// punkt i klossen (kan være brøk) -> punkt på skjermen
function localPoint(V, p, b, lx, ly, lz) {
  let X, Y;
  switch (b.r & 3) {
    case 0: X = b.x + lx; Y = b.y + ly; break;
    case 1: X = b.x + p.d - ly; Y = b.y + lx; break;
    case 2: X = b.x + p.w - lx; Y = b.y + p.d - ly; break;
    default: X = b.x + ly; Y = b.y + p.w - lx;
  }
  let vx, vy;
  switch (V.v) { case 0: vx = X; vy = Y; break; case 1: vx = N - Y; vy = X; break; case 2: vx = N - X; vy = N - Y; break; default: vx = Y; vy = N - X; }
  return [V.ox + (vx - vy) * V.TW, V.oy + (vx + vy) * V.TH - (b.z + lz + (b.dz || 0)) * V.PH, vx + vy];
}

function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); }
function fillPoly(c, pts, col, seam) { poly(c, pts); c.fillStyle = col; c.fill(); if (seam) { c.strokeStyle = col; c.lineWidth = 0.7; c.stroke(); } }

function stud(c, V, cx, cy, S) {
  const rx = 0.3 * R2 * V.TW, ry = rx / 2, sh = 0.52 * V.PH;
  c.fillStyle = S.right;
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - sh); c.lineTo(cx + rx, cy - sh); c.closePath(); c.fill();
  c.fillStyle = S.left; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI / 2, Math.PI); c.lineTo(cx - rx, cy - sh); c.lineTo(cx, cy - sh); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(cx, cy - sh, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = S.top; c.fill();
  c.strokeStyle = S.line; c.lineWidth = V.lw * 0.8; c.stroke();
}

// Alle cellene som skal tegnes, sortert bakfra og framover.
function buildItems(world, V, ghosts) {
  const v = V.v, items = [];
  const d0 = DIRS[(4 - v) % 4], d1 = DIRS[(5 - v) % 4];      // retningene mot oss, på plata
  const pushBrick = (b, ghost) => {
    const p = PIECE[b.t];
    for (const pc of pieceCells(p)) {
      if (pc.kind === 'none') continue;
      const w = toWorld(p, b, pc.i, pc.j), z = b.z + pc.k;
      if (!ghost && pc.kind === 'box' && world.solid(w[0] + d0[0], w[1] + d0[1], z) && world.solid(w[0] + d1[0], w[1] + d1[1], z) && world.solid(w[0], w[1], z + 1)) continue;
      const q = w2v(v, w[0], w[1]);
      items.push({ key: (q[0] + q[1]) * (H + 2) + z + 1, vx: q[0], vy: q[1], z, X: w[0], Y: w[1], b, p, pc, ghost });
    }
  };
  for (const b of world.bricks.values()) pushBrick(b, null);
  if (ghosts) for (const g of ghosts) pushBrick(g.b, g);
  if (V.ground) for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!world.at(x, y, 0)) { const q = w2v(v, x, y); items.push({ key: (q[0] + q[1]) * (H + 2), vx: q[0], vy: q[1], z: -1, gs: true }); }
  items.sort((a, b) => a.key - b.key);
  return items;
}

const LD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const GROUND = shadesOf('#49A85A');

function render(c, world, V, ghosts) {
  const { TW, TH, PH, ox, oy, v } = V;
  V.lw = Math.max(0.7, TW * 0.05);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (V.ground) {
    const A = [ox, oy], B = [ox + N * TW, oy + N * TH], C = [ox, oy + 2 * N * TH], D = [ox - N * TW, oy + N * TH], t = PH * 1.2;
    fillPoly(c, [D[0], D[1], C[0], C[1], C[0], C[1] + t, D[0], D[1] + t], mix(GROUND.hex, '#000000', 0.12));
    fillPoly(c, [B[0], B[1], C[0], C[1], C[0], C[1] + t, B[0], B[1] + t], mix(GROUND.hex, '#000000', 0.26));
    fillPoly(c, [A[0], A[1], B[0], B[1], C[0], C[1], D[0], D[1]], GROUND.left);
  }
  const items = buildItems(world, V, ghosts), arts = new Map();
  for (const it of items) {
    const x0 = ox + (it.vx - it.vy) * TW, yb = oy + (it.vx + it.vy) * TH;
    if (it.gs) { c.globalAlpha = 1; stud(c, V, x0, yb + TH, GROUND); continue; }
    const b = it.b, p = it.p, pc = it.pc, g = it.ghost;
    const S = g && g.bad ? BAD : shades(b.c);
    const y0 = yb - (it.z + (b.dz || 0)) * PH;
    it.sx = x0; it.sy = y0;
    c.globalAlpha = (g ? g.alpha : 1) * S.a;
    const seam = !g && S.a === 1;
    // nabo i en retning sett fra oss: 0 mot høyre-fram, 1 mot venstre-fram, 2 og 3 bakover, 4 opp, 5 ned
    const nb = (dir) => {
      let n;
      if (dir < 4) { const l = LD[(dir - v - b.r + 8) % 4]; n = cellAt(p, pc.i + l[0], pc.j + l[1], pc.k); }
      else n = cellAt(p, pc.i, pc.j, pc.k + (dir === 4 ? 1 : -1));
      if (n && (n.kind === 'box' || n.kind === 'wedge')) return 1;
      if (dir === 4) return world.solid(it.X, it.Y, it.z + 1) ? 2 : 0;
      if (dir === 5) return 0;
      const d = DIRS[(dir - v + 4) % 4];
      return world.solid(it.X + d[0], it.Y + d[1], it.z) ? 2 : 0;
    };
    const P = (a, bb, h) => [x0 + (a - bb) * TW, y0 + (a + bb) * TH - h * PH];
    const seg = (a, q) => { c.moveTo(a[0], a[1]); c.lineTo(q[0], q[1]); };
    if (pc.kind === 'box') {
      const up = nb(4), n0 = nb(0), n1 = nb(1);
      if (!up) fillPoly(c, [x0, y0 - PH, x0 + TW, y0 + TH - PH, x0, y0 + 2 * TH - PH, x0 - TW, y0 + TH - PH], S.top, seam);
      if (!n0) fillPoly(c, [x0 + TW, y0 + TH, x0, y0 + 2 * TH, x0, y0 + 2 * TH - PH, x0 + TW, y0 + TH - PH], S.right, seam);
      if (!n1) fillPoly(c, [x0 - TW, y0 + TH, x0, y0 + 2 * TH, x0, y0 + 2 * TH - PH, x0 - TW, y0 + TH - PH], S.left, seam);
      if (p.decals && (!n0 || !n1)) decals(c, V, it, S, !n0, !n1, x0, y0);
      c.beginPath();
      if (!up) {
        if (nb(2) !== 1) seg(P(0, 0, 1), P(0, 1, 1));
        if (nb(3) !== 1) seg(P(0, 0, 1), P(1, 0, 1));
        if (n0 !== 1) seg(P(1, 0, 1), P(1, 1, 1));
        if (n1 !== 1) seg(P(0, 1, 1), P(1, 1, 1));
      }
      const dn = nb(5);
      if (!n0) {
        if (nb(3) !== 1) seg(P(1, 0, 0), P(1, 0, 1));
        if (n1 !== 1) seg(P(1, 1, 0), P(1, 1, 1));
        if (dn !== 1) seg(P(1, 0, 0), P(1, 1, 0));
        if (up === 2) seg(P(1, 0, 1), P(1, 1, 1));
      }
      if (!n1) {
        if (nb(2) !== 1) seg(P(0, 1, 0), P(0, 1, 1));
        if (n0 !== 1) seg(P(1, 1, 0), P(1, 1, 1));
        if (dn !== 1) seg(P(0, 1, 0), P(1, 1, 0));
        if (up === 2) seg(P(0, 1, 1), P(1, 1, 1));
      }
      c.strokeStyle = S.line; c.lineWidth = V.lw; c.stroke();
    } else if (pc.kind === 'wedge') {
      const q = (pc.wd + b.r + v) % 4, u1 = (pc.wn - 1 - pc.wk) / pc.wn, u2 = (pc.wn - pc.wk) / pc.wn;
      // (u: fra høy til lav kant, s: bortover, h: høyde) -> skjerm
      const W = (u, s, h) => (q === 0 ? P(u, s, h) : q === 1 ? P(s, u, h) : q === 2 ? P(1 - u, s, h) : P(s, 1 - u, h));
      const sideDir = q % 2 === 0 ? 1 : 0, nSide = nb(sideDir), dn = nb(5);
      c.strokeStyle = S.line; c.lineWidth = V.lw;
      if (q >= 2) {       // skrår bort fra oss: vi ser den rette bakveggen
        const nBack = nb(q - 2);
        if (!nBack) { fillPoly(c, [].concat(W(0, 0, 0), W(0, 1, 0), W(0, 1, 1), W(0, 0, 1)), q === 2 ? S.right : S.left, seam); c.beginPath(); seg(W(0, 0, 0), W(0, 1, 0)); seg(W(0, 0, 0), W(0, 0, 1)); seg(W(0, 1, 0), W(0, 1, 1)); if (pc.wk === pc.wn - 1) seg(W(0, 0, 1), W(0, 1, 1)); c.stroke(); }
      }
      if (!nSide) {
        fillPoly(c, [].concat(W(0, 1, 0), W(0, 1, 1), W(u1, 1, 1), W(u2, 1, 0)), sideDir === 1 ? S.left : S.right, seam);
        c.beginPath(); seg(W(u1, 1, 1), W(u2, 1, 0)); if (dn !== 1) seg(W(0, 1, 0), W(u2, 1, 0)); c.stroke();
      }
      if (q < 2) {
        fillPoly(c, [].concat(W(u1, 0, 1), W(u1, 1, 1), W(u2, 1, 0), W(u2, 0, 0)), q === 0 ? S.slopeR : S.slopeL, seam);
        c.beginPath();
        if (nb(q === 0 ? 1 : 0) !== 1) seg(W(u1, 1, 1), W(u2, 1, 0));
        if (nb(q === 0 ? 3 : 2) !== 1) seg(W(u1, 0, 1), W(u2, 0, 0));
        if (pc.wk === 0) seg(W(u2, 0, 0), W(u2, 1, 0));
        if (pc.wk === pc.wn - 1) seg(W(u1, 0, 1), W(u1, 1, 1));
        c.stroke();
      }
    } else if (pc.kind === 'cyl') {
      const cx = x0, cb = y0 + TH, ct = cb - PH, r0 = pc.r0 * R2 * TW, r1 = pc.r1 * R2 * TW;
      const gr = c.createLinearGradient(cx - r0, 0, cx + r0, 0); gr.addColorStop(0, S.top); gr.addColorStop(0.45, S.left); gr.addColorStop(1, S.right);
      c.beginPath(); c.ellipse(cx, cb, r0, r0 / 2, 0, 0, Math.PI); c.lineTo(cx - r1, ct); c.lineTo(cx + r1, ct); c.closePath(); c.fillStyle = gr; c.fill();
      c.strokeStyle = S.line; c.lineWidth = V.lw * 0.8;
      c.beginPath(); c.moveTo(cx - r0, cb); c.lineTo(cx - r1, ct); c.moveTo(cx + r0, cb); c.lineTo(cx + r1, ct); if (pc.k === 0) c.ellipse(cx, cb, r0, r0 / 2, 0, 0, Math.PI); c.stroke();
      c.beginPath(); c.ellipse(cx, ct, r1, r1 / 2, 0, 0, Math.PI * 2); c.fillStyle = S.top; c.fill();
      if (!cellAt(p, pc.i, pc.j, pc.k + 1)) c.stroke();
    } else if (pc.kind === 'art') {
      // hele figuren tegnes først på et eget lite lerret, og så klippes biten som hører til denne cella, ut
      let off = arts.get(b);
      if (!off) { off = makeArt(c, V, b, p, S); arts.set(b, off); }
      c.save();
      const e = 0.8;
      poly(c, [x0, y0 - PH - e, x0 + TW + e, y0 + TH - PH - e, x0 + TW + e, y0 + TH + e, x0, y0 + 2 * TH + e, x0 - TW - e, y0 + TH + e, x0 - TW - e, y0 + TH - PH - e]); c.clip();
      c.drawImage(off.cv, off.x, off.y, off.w, off.h);
      c.restore();
    }
    if (pc.stud && !world.at(it.X, it.Y, it.z + 1)) stud(c, V, x0, y0 + TH - PH, S);
  }
  c.globalAlpha = 1;
  return items;
}

// Påmalte felt (vindusglass, dørblad, øye): tegnes i veggens egne mål (knotter bortover, plater oppover)
function decals(c, V, it, S, showR, showL, x0, y0) {
  const { TW, TH, PH, v } = V, b = it.b, p = it.p, pc = it.pc;
  for (let nd = 0; nd < 2; nd++) {
    if (!(nd === 0 ? showR : showL)) continue;
    const ln = (nd - v - b.r + 8) % 4;
    const list = p.decals.filter((d) => d.face === ln);
    if (!list.length) continue;
    const alongX = ln % 2 === 1, idx = alongX ? pc.i : pc.j;
    const pos = ((alongX ? 0 : 1) + b.r + v) % 4 < 2;          // øker klossens egen akse mot høyre-fram / venstre-fram?
    // veggens to nederste hjørner på skjermen, i retning der skjermaksen øker
    const A = nd === 0 ? [x0 + TW, y0 + TH] : [x0 - TW, y0 + TH], B = [x0, y0 + 2 * TH];
    const from = pos ? A : B, to = pos ? B : A;
    const ex = to[0] - from[0], ey = to[1] - from[1];
    c.save();
    c.transform(ex, ey, 0, -PH, from[0] - idx * ex, from[1] - idx * ey + pc.k * PH);
    const mx = 0.7 / TW, mz = 0.7 / PH; c.beginPath(); c.rect(idx - mx, pc.k - mz, 1 + 2 * mx, 1 + 2 * mz); c.clip();
    for (const d of list) {
      c.fillStyle = d.col === 'self' ? S.left : d.col === 'dark' ? S.dark : d.col;
      if (d.shape === 'ell') { c.beginPath(); c.ellipse(d.x, d.z, d.rx, d.rx / 0.4, 0, 0, Math.PI * 2); c.fill(); }
      else c.fillRect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0);
    }
    c.restore();
  }
}

// ---------- Klosser som tegnes som en hel figur (hjul og figur) ----------
function artBox(c, V, p, b, x0, y0, z0, x1, y1, z1, hex) {
  const S = shadesOf(hex);
  const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => localPoint(V, p, b, q[0], q[1], 0));
  // sorter hjørnene: bakerst, høyre, fremst, venstre
  let back = 0, front = 0;
  for (let i = 1; i < 4; i++) { if (pts[i][2] < pts[back][2]) back = i; if (pts[i][2] > pts[front][2]) front = i; }
  const rest = [0, 1, 2, 3].filter((i) => i !== back && i !== front);
  const right = pts[rest[0]][0] > pts[rest[1]][0] ? rest[0] : rest[1], left = rest[0] === right ? rest[1] : rest[0];
  const Bk = pts[back], F = pts[front], Rt = pts[right], Lf = pts[left], a = z0 * V.PH, t = z1 * V.PH;
  fillPoly(c, [Bk[0], Bk[1] - t, Rt[0], Rt[1] - t, F[0], F[1] - t, Lf[0], Lf[1] - t], S.top, true);
  fillPoly(c, [Rt[0], Rt[1] - a, F[0], F[1] - a, F[0], F[1] - t, Rt[0], Rt[1] - t], S.right, true);
  fillPoly(c, [Lf[0], Lf[1] - a, F[0], F[1] - a, F[0], F[1] - t, Lf[0], Lf[1] - t], S.left, true);
  c.strokeStyle = S.line; c.lineWidth = V.lw * 0.7;
  c.beginPath(); c.moveTo(Lf[0], Lf[1] - a); c.lineTo(F[0], F[1] - a); c.lineTo(Rt[0], Rt[1] - a); c.lineTo(Rt[0], Rt[1] - t); c.lineTo(Bk[0], Bk[1] - t); c.lineTo(Lf[0], Lf[1] - t); c.closePath();
  c.moveTo(Lf[0], Lf[1] - t); c.lineTo(F[0], F[1] - t); c.lineTo(Rt[0], Rt[1] - t); c.moveTo(F[0], F[1] - t); c.lineTo(F[0], F[1] - a); c.stroke();
}
function artCyl(c, V, p, b, x, y, z0, z1, r, hex) {
  const S = shadesOf(hex), q = localPoint(V, p, b, x, y, 0), rx = r * R2 * V.TW, cb = q[1] - z0 * V.PH, ct = q[1] - z1 * V.PH;
  const gr = c.createLinearGradient(q[0] - rx, 0, q[0] + rx, 0); gr.addColorStop(0, S.top); gr.addColorStop(0.45, S.left); gr.addColorStop(1, S.right);
  c.beginPath(); c.ellipse(q[0], cb, rx, rx / 2, 0, 0, Math.PI); c.lineTo(q[0] - rx, ct); c.lineTo(q[0] + rx, ct); c.closePath(); c.fillStyle = gr; c.fill();
  c.strokeStyle = S.line; c.lineWidth = V.lw * 0.7; c.stroke();
  c.beginPath(); c.ellipse(q[0], ct, rx, rx / 2, 0, 0, Math.PI * 2); c.fillStyle = S.top; c.fill(); c.stroke();
}
function makeArt(c, V, b, p, S) {
  const o = outline(V, b), k = c.getTransform().a || 1;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); }
  x0 = Math.floor(x0) - 3; y0 = Math.floor(y0) - 3; const w = Math.ceil(x1 - x0) + 3, h = Math.ceil(y1 - y0) + 3;
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.lineJoin = 'round'; g.lineCap = 'round';
  ART[p.kind](g, V, b, p, S);
  return { cv, x: x0, y: y0, w, h };
}
const SKIN = '#F7C81C';
const ART = {
  wheels(c, V, b, p) {
    const inc = (b.r + V.v) % 4 < 2;                     // peker akselen mot oss?
    for (const far of inc ? [0, 3] : [3, 0]) ART.wheel(c, V, b, p, far, inc);
  },
  wheel(c, V, b, p, far, inc) {
    const xa = far + 0.14, xb = far + 0.86, near = inc ? xb : xa, back = inc ? xa : xb;
    const ring = (x, r) => { c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, q = localPoint(V, p, b, x, 1 + 0.8 * r * Math.cos(a), 2 + 2 * r * Math.sin(a)); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath(); };
    c.fillStyle = '#1E1E22';
    for (let i = 0; i <= 6; i++) { ring(back + (near - back) * i / 6, 1); c.fill(); }
    ring(near, 1); c.fillStyle = '#2E2E34'; c.fill(); c.strokeStyle = '#55555C'; c.lineWidth = V.lw; c.stroke();
    ring(near, 0.56); c.fillStyle = '#D4D8DC'; c.fill(); c.strokeStyle = '#8A9096'; c.stroke();
    ring(near, 0.16); c.fillStyle = '#8A9096'; c.fill();
  },
  fig(c, V, b, p, S) {
    const legs = '#2F5FB3', body = S.hex;
    const parts = [
      ['b', 0.45, 0.25, 0, 0.95, 0.75, 4, legs], ['b', 1.05, 0.25, 0, 1.55, 0.75, 4, legs], ['b', 0.45, 0.25, 4, 1.55, 0.75, 4.8, legs],
      ['b', 0.42, 0.24, 4.8, 1.58, 0.76, 8.3, body],
      ['b', 0.14, 0.34, 5.6, 0.42, 0.66, 8.2, body], ['b', 1.58, 0.34, 5.6, 1.86, 0.66, 8.2, body],
      ['b', 0.16, 0.36, 4.9, 0.4, 0.64, 5.6, SKIN], ['b', 1.6, 0.36, 4.9, 1.84, 0.64, 5.6, SKIN],
      ['c', 1, 0.5, 8.3, 10.5, 0.37, SKIN], ['c', 1, 0.5, 10.5, 11, 0.2, SKIN]
    ];
    const depth = (q) => (q[0] === 'b' ? localPoint(V, p, b, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2, 0)[2] : localPoint(V, p, b, q[1], q[2], 0)[2]);
    const order = parts.map((q, i) => ({ q, d: depth(q) * 100 + (q[0] === 'b' ? q[3] : q[3]) + i * 0.001 })).sort((a, d) => a.d - d.d);
    for (const o of order) { const q = o.q; if (q[0] === 'b') artBox(c, V, p, b, q[1], q[2], q[3], q[4], q[5], q[6], q[7]); else artCyl(c, V, p, b, q[1], q[2], q[3], q[4], q[5], q[6]); }
    if ((1 + b.r + V.v) % 4 < 2) {                       // ansiktet vender mot oss
      const dot = (lx, lz, r) => { const q = localPoint(V, p, b, lx, 0.87, lz); c.beginPath(); c.arc(q[0], q[1], r * V.TW, 0, Math.PI * 2); c.fill(); };
      c.fillStyle = '#1B1B1F'; dot(0.87, 9.75, 0.07); dot(1.13, 9.75, 0.07);
      const a = localPoint(V, p, b, 0.84, 0.87, 9.2), m = localPoint(V, p, b, 1, 0.87, 8.95), e = localPoint(V, p, b, 1.16, 0.87, 9.2);
      c.strokeStyle = '#1B1B1F'; c.lineWidth = Math.max(1, V.TW * 0.05); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); c.stroke();
    }
  }
};

// ---------- Hva peker fingeren på? ----------
// Går gjennom cellene forfra og bakover. Gir cella, hvilken side som ble truffet ('top', 0 eller 1) og klossen.
function hitCell(V, it, sx, sy) {
  const { TW, TH, PH } = V, dx = (sx - it.sx) / TW, ry = sy - it.sy;
  const dyT = (ry + PH) / TH, a = (dx + dyT) / 2, bb = (dyT - dx) / 2;
  if (a >= 0 && a < 1 && bb >= 0 && bb < 1) return 'top';
  if (dx >= 0 && dx <= 1) { const h = ((2 - dx) * TH - ry) / PH; if (h >= 0 && h <= 1) return 0; }
  if (dx <= 0 && dx >= -1) { const h = ((dx + 2) * TH - ry) / PH; if (h >= 0 && h <= 1) return 1; }
  return null;
}
function pick(V, items, sx, sy, wantGhost) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.gs || !!it.ghost !== !!wantGhost) continue;
    const f = hitCell(V, it, sx, sy);
    if (f !== null) return { x: it.X, y: it.Y, z: it.z, face: f, b: it.b, ghost: it.ghost };
  }
  if (wantGhost) return null;
  const u = (sx - V.ox) / V.TW, w = (sy - V.oy) / V.TH, vx = Math.floor((u + w) / 2), vy = Math.floor((w - u) / 2);
  if (vx < 0 || vy < 0 || vx >= N || vy >= N) return null;
  const q = v2w(V.v, vx, vy);
  return { x: q[0], y: q[1], z: -1, face: 'top', b: null };
}
// Alle de gjennomsiktige klossene som ligger under fingeren, den nærmeste først
function pickGhosts(V, items, sx, sy) {
  const out = [];
  for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.ghost && out.indexOf(it.ghost) < 0 && hitCell(V, it, sx, sy) !== null) out.push(it.ghost); }
  return out;
}
// Ruta og høyden en ny kloss skal sikte på, ut fra det fingeren traff
function aim(V, hit) {
  if (hit.face === 'top') return { x: hit.x, y: hit.y, zr: hit.z + 1 };
  const d = DIRS[(hit.face - V.v + 4) % 4], x = hit.x + d[0], y = hit.y + d[1];
  if (x < 0 || y < 0 || x >= N || y >= N) return { x: hit.x, y: hit.y, zr: hit.z + 1 };
  return { x, y, zr: hit.z };
}

// Omrisset av en kloss på skjermen (sekskant rundt hele klossen)
function outline(V, b) {
  const p = PIECE[b.t];
  const pts = [[0, 0], [p.w, 0], [p.w, p.d], [0, p.d]].map((q) => localPoint(V, p, b, q[0], q[1], 0));
  let back = 0, front = 0;
  for (let i = 1; i < 4; i++) { if (pts[i][2] < pts[back][2]) back = i; if (pts[i][2] > pts[front][2]) front = i; }
  const rest = [0, 1, 2, 3].filter((i) => i !== back && i !== front);
  const right = pts[rest[0]][0] > pts[rest[1]][0] ? rest[0] : rest[1], left = rest[0] === right ? rest[1] : rest[0];
  const t = p.h * V.PH, Bk = pts[back], F = pts[front], Rt = pts[right], Lf = pts[left];
  return [Bk[0], Bk[1] - t, Rt[0], Rt[1] - t, Rt[0], Rt[1], F[0], F[1], Lf[0], Lf[1], Lf[0], Lf[1] - t];
}

// ---------- Små bilder (knapper, forsiden) ----------
// Tegner en liste med klosser [[type, farge, x, y, z, r], ...] så den fyller et kvadratisk lerret.
function thumb(bricks, size, opt) {
  opt = opt || {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(size * dpr);
  cv.style.width = cv.style.height = size + 'px';
  drawFit(cv.getContext('2d'), bricks, 0, 0, cv.width, cv.height, opt);
  return cv;
}
function drawFit(c, bricks, x, y, w, h, opt) {
  opt = opt || {};
  const world = new World().load(bricks);
  const V0 = makeView(opt.v || 0, 0, 0, 1);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const b of world.bricks.values()) { const o = outline(V0, b); for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } }
  if (x1 < x0) return;
  y0 -= 0.35;                                             // plass til knottene øverst
  const pad = opt.pad != null ? opt.pad : 0.1;
  const TW = Math.min(w * (1 - 2 * pad) / (x1 - x0), h * (1 - 2 * pad) / (y1 - y0), opt.maxTW || 1e9);
  const V = makeView(opt.v || 0, x + w / 2 - (x0 + x1) / 2 * TW, y + h / 2 - (y0 + y1) / 2 * TW, TW);
  render(c, world, V, null);
}

KB.iso = { World, PIECE, COLOR, DIRS, makeView, render, pick, pickGhosts, aim, outline, thumb, drawFit, shades, sizeOf, mix, w2v };
})();
