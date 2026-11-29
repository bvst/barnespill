// Labyrinten: et tegnespill for barn. Finn veien gjennom labyrinten ved å tegne.
// All grafikk lages med kode; spillet virker uten nett.
(() => {
'use strict';

// ---------- innstillinger ----------
const LEVELS = [
  { n: 4,  name: 'Veldig lett',    icon: '🐣', mix: 0 },
  { n: 6,  name: 'Lett',           icon: '🐥', mix: 0 },
  { n: 9,  name: 'Middels',        icon: '🦊', mix: 0.15 },
  { n: 13, name: 'Vanskelig',      icon: '🦁', mix: 0.3 },
  { n: 19, name: 'Supervanskelig', icon: '🐉', mix: 0.45 },
];
// Hvem som skal finne veien – og hva de leter etter
const THEMES = [
  ['🐭', '🧀'], ['🐰', '🥕'], ['🐝', '🌻'], ['🐶', '🦴'], ['🐱', '🐟'],
  ['🐵', '🍌'], ['🐻', '🍯'], ['🐢', '🍓'], ['🚗', '🏠'], ['🚀', '🌙'], ['🐞', '🌸'],
];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#ec407a'];
const PEN_W = 0.28;     // strekbredde, i ruter
const ERASER_W = 0.9;   // viskelærbredde, i ruter
const N = 1, E = 2, S = 4, W = 8;   // åpninger i hver rute

// ---------- små hjelpere ----------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privat modus o.l. */ } },
};

// ---------- labyrint ----------
// "Growing tree": mix = 0 gir lange, svingete ganger (lett),
// høyere mix gir flere blindveier og valg (vanskeligere).
function makeMaze(cols, rows, mix, rnd = Math.random) {
  const open = new Uint8Array(cols * rows);
  const seen = new Uint8Array(cols * rows);
  const first = Math.floor(rnd() * cols * rows);
  const active = [first];
  seen[first] = 1;
  while (active.length) {
    const i = rnd() < mix ? Math.floor(rnd() * active.length) : active.length - 1;
    const c = active[i], x = c % cols, y = (c / cols) | 0;
    const nb = [];
    if (y > 0 && !seen[c - cols]) nb.push([c - cols, N, S]);
    if (x < cols - 1 && !seen[c + 1]) nb.push([c + 1, E, W]);
    if (y < rows - 1 && !seen[c + cols]) nb.push([c + cols, S, N]);
    if (x > 0 && !seen[c - 1]) nb.push([c - 1, W, E]);
    if (!nb.length) { active.splice(i, 1); continue; }
    const [d, a, b] = nb[Math.floor(rnd() * nb.length)];
    open[c] |= a; open[d] |= b; seen[d] = 1;
    active.push(d);
  }
  const m = { cols, rows, open };
  // Start på den ene langsiden, mål på motsatt side – så langt unna som mulig.
  const wide = cols >= rows;
  if (wide) {
    m.start = Math.floor(rnd() * rows) * cols;
    m.startSide = W; m.goalSide = E;
  } else {
    m.start = Math.floor(rnd() * cols);
    m.startSide = N; m.goalSide = S;
  }
  const { dist } = bfs(m, m.start);
  let best = -1;
  for (let k = 0; k < (wide ? rows : cols); k++) {
    const c = wide ? k * cols + cols - 1 : (rows - 1) * cols + k;
    if (dist[c] > best) { best = dist[c]; m.goal = c; }
  }
  return m;
}

function bfs(m, from) {
  const { cols, open } = m;
  const dist = new Int32Array(open.length).fill(-1);
  const prev = new Int32Array(open.length).fill(-1);
  const q = [from]; dist[from] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h];
    const step = (d, bit) => { if ((open[c] & bit) && dist[d] < 0) { dist[d] = dist[c] + 1; prev[d] = c; q.push(d); } };
    step(c - cols, N); step(c + 1, E); step(c + cols, S); step(c - 1, W);
  }
  return { dist, prev };
}

function solution(m) {
  const { prev } = bfs(m, m.start);
  const path = [];
  for (let c = m.goal; c >= 0; c = prev[c]) path.push(c);
  return path.reverse();
}

// Tegner veggene. (ox, oy) = øvre venstre hjørne, cs = rutestørrelse.
function wallPath(g, m, ox, oy, cs) {
  const { cols, rows, open } = m;
  g.beginPath();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = y * cols + x, px = ox + x * cs, py = oy + y * cs;
      const gap = (side) => (c === m.start && m.startSide === side) || (c === m.goal && m.goalSide === side);
      if (!(open[c] & N) && !gap(N)) { g.moveTo(px, py); g.lineTo(px + cs, py); }
      if (!(open[c] & W) && !gap(W)) { g.moveTo(px, py); g.lineTo(px, py + cs); }
      if (x === cols - 1 && !gap(E)) { g.moveTo(px + cs, py); g.lineTo(px + cs, py + cs); }
      if (y === rows - 1 && !gap(S)) { g.moveTo(px, py + cs); g.lineTo(px + cs, py + cs); }
    }
  }
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Liten forhåndsvisning (vanskelighetsvalg og app-ikon)
function drawPreview(g, size, n, seed, opts = {}) {
  const m = makeMaze(n, n, 0.2, mulberry32(seed));
  const pad = size * (opts.pad ?? 0.08);
  const cs = (size - 2 * pad) / n;
  g.clearRect(0, 0, size, size);
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, size, size); }
  roundRect(g, pad * 0.5, pad * 0.5, size - pad, size - pad, size * 0.08);
  g.fillStyle = '#fffdf7'; g.fill();
  g.lineCap = 'round';
  if (opts.solution) {
    const path = solution(m);
    g.beginPath();
    path.forEach((c, i) => {
      const x = pad + (c % n + 0.5) * cs, y = pad + (((c / n) | 0) + 0.5) * cs;
      if (!i) g.moveTo(x - cs * 0.6, y);
      g.lineTo(x, y);
    });
    const last = path[path.length - 1];
    g.lineTo(pad + (last % n + 1.1) * cs, pad + (((last / n) | 0) + 0.5) * cs);
    g.strokeStyle = '#e53935'; g.lineWidth = cs * 0.3; g.lineJoin = 'round'; g.stroke();
  }
  wallPath(g, m, pad, pad, cs);
  g.strokeStyle = '#5b3fa0'; g.lineWidth = Math.max(1.5, cs * (opts.wall ?? 0.16)); g.stroke();
}

// ---------- tilstand ----------
const board = document.getElementById('board');
const mazeCanvas = document.getElementById('mazeCanvas');
const drawCanvas = document.getElementById('drawCanvas');
const mctx = mazeCanvas.getContext('2d');
const dctx = drawCanvas.getContext('2d');
const ring = document.getElementById('eraserRing');
const dialog = document.getElementById('levelDialog');

let level = Math.min(LEVELS.length - 1, Math.max(0, parseInt(store.get('labyrint-level'), 10) || 0));
let maze = null, theme = THEMES[0];
let showSolution = false;
let tool = 'pen', color = COLORS[0];
let history = [];            // { kind: 'stroke', ... } eller { kind: 'clear' }
const live = new Map();      // pointerId -> strek som tegnes nå
let BW = 0, BH = 0, dpr = 1, ox = 0, oy = 0, cs = 1;

function visibleStrokes() {
  let i = history.length - 1;
  while (i >= 0 && history[i].kind !== 'clear') i--;
  return history.slice(i + 1);
}

// ---------- tegning av labyrinten ----------
function layout() {
  const r = board.getBoundingClientRect();
  BW = Math.max(1, r.width); BH = Math.max(1, r.height);
  dpr = Math.min(3, window.devicePixelRatio || 1);
  for (const c of [mazeCanvas, drawCanvas]) {
    c.width = Math.round(BW * dpr); c.height = Math.round(BH * dpr);
  }
  if (!maze) return;
  const pad = Math.max(6, Math.min(BW, BH) * 0.02);
  cs = Math.min((BW - 2 * pad) / (maze.cols + 1), (BH - 2 * pad) / (maze.rows + 1));
  ox = (BW - cs * maze.cols) / 2;
  oy = (BH - cs * maze.rows) / 2;
  drawMaze();
  redrawStrokes();
}

function cellCenter(c) {
  return [ox + (c % maze.cols + 0.5) * cs, oy + (((c / maze.cols) | 0) + 0.5) * cs];
}
function outside(c, side) {
  const [x, y] = cellCenter(c);
  if (side === W) return [x - cs, y];
  if (side === E) return [x + cs, y];
  if (side === N) return [x, y - cs];
  return [x, y + cs];
}

function drawMaze() {
  const g = mctx;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, BW, BH);
  const m = maze;
  const fw = cs * m.cols, fh = cs * m.rows;
  const wall = Math.max(2.5, cs * 0.14);

  // papir
  g.save();
  g.shadowColor = 'rgba(40,20,90,.25)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  roundRect(g, ox - cs * 0.35, oy - cs * 0.35, fw + cs * 0.7, fh + cs * 0.7, Math.min(24, cs * 0.6));
  g.fillStyle = '#fffdf7'; g.fill();
  g.restore();

  // start og mål
  const halo = (c, col) => {
    const [x, y] = cellCenter(c);
    g.beginPath(); g.arc(x, y, cs * 0.46, 0, Math.PI * 2);
    g.fillStyle = col; g.fill();
  };
  halo(m.start, '#c8f7c5');
  halo(m.goal, '#fff0a8');

  // piler inn og ut
  const arrow = (from, to, col) => {
    const [x1, y1] = from, [x2, y2] = to;
    const a = Math.atan2(y2 - y1, x2 - x1), h = cs * 0.22;
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(2, cs * 0.08); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8); g.stroke();
    g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - Math.cos(a - 0.5) * h, y2 - Math.sin(a - 0.5) * h);
    g.lineTo(x2 - Math.cos(a + 0.5) * h, y2 - Math.sin(a + 0.5) * h);
    g.closePath(); g.fill();
  };
  const sOut = outside(m.start, m.startSide), sIn = cellCenter(m.start);
  arrow(sOut, [(sOut[0] * 0.45 + sIn[0] * 0.55), (sOut[1] * 0.45 + sIn[1] * 0.55)], '#43a047');
  const gIn = cellCenter(m.goal), gOut = outside(m.goal, m.goalSide);
  arrow([(gOut[0] * 0.45 + gIn[0] * 0.55), (gOut[1] * 0.45 + gIn[1] * 0.55)], gOut, '#f9a825');

  // fasit
  if (showSolution) {
    const path = solution(m);
    g.beginPath();
    path.forEach((c, i) => { const [x, y] = cellCenter(c); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = 'rgba(255, 193, 7, .55)'; g.lineWidth = cs * 0.5; g.lineCap = 'round'; g.lineJoin = 'round';
    g.stroke();
    g.setLineDash([cs * 0.15, cs * 0.25]);
    g.strokeStyle = '#b8860b'; g.lineWidth = Math.max(1.5, cs * 0.07); g.stroke();
    g.setLineDash([]);
  }

  // vegger
  wallPath(g, m, ox, oy, cs);
  g.strokeStyle = '#5b3fa0'; g.lineWidth = wall; g.lineCap = 'round'; g.stroke();

  // figurer
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(cs * 0.66)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  const [sx, sy] = cellCenter(m.start), [gx, gy] = cellCenter(m.goal);
  g.fillText(theme[0], sx, sy + cs * 0.04);
  g.fillText(theme[1], gx, gy + cs * 0.04);
}

// ---------- streker ----------
function px(p) { return [ox + p[0] * cs, oy + p[1] * cs]; }
function strokeWidthPx(s) { return s.tool === 'eraser' ? Math.max(18, s.w * cs) : Math.max(4, s.w * cs); }

function setStyle(s) {
  const g = dctx;
  g.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
  g.strokeStyle = g.fillStyle = s.tool === 'eraser' ? '#000' : s.color;
  g.lineWidth = strokeWidthPx(s);
  g.lineCap = 'round'; g.lineJoin = 'round';
}

function paintStroke(s, from = 0) {
  const g = dctx;
  setStyle(s);
  const pts = s.pts;
  if (pts.length === 1) {
    const [x, y] = px(pts[0]);
    g.beginPath(); g.arc(x, y, g.lineWidth / 2, 0, Math.PI * 2); g.fill();
    return;
  }
  g.beginPath();
  const [x0, y0] = px(pts[Math.max(0, from - 1)]);
  g.moveTo(x0, y0);
  for (let i = Math.max(1, from); i < pts.length; i++) { const [x, y] = px(pts[i]); g.lineTo(x, y); }
  g.stroke();
}

function redrawStrokes() {
  dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, BW, BH);
  for (const s of visibleStrokes()) paintStroke(s);
  for (const s of live.values()) paintStroke(s);
  updateButtons();
}

function toMaze(e) {
  const r = drawCanvas.getBoundingClientRect();
  return [(e.clientX - r.left - ox) / cs, (e.clientY - r.top - oy) / cs];
}

function showRing(e, s) {
  if (s.tool !== 'eraser') return;
  const r = board.getBoundingClientRect(), d = strokeWidthPx(s);
  ring.style.width = ring.style.height = d + 'px';
  ring.style.left = (e.clientX - r.left) + 'px';
  ring.style.top = (e.clientY - r.top) + 'px';
  ring.classList.remove('hidden');
}

drawCanvas.addEventListener('pointerdown', (e) => {
  if (!maze || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  drawCanvas.setPointerCapture(e.pointerId);
  const s = { kind: 'stroke', tool, color, w: tool === 'eraser' ? ERASER_W : PEN_W, pts: [toMaze(e)] };
  live.set(e.pointerId, s);
  paintStroke(s);
  showRing(e, s);
});

drawCanvas.addEventListener('pointermove', (e) => {
  const s = live.get(e.pointerId);
  if (!s) return;
  e.preventDefault();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  const from = s.pts.length;
  for (const ev of (evs.length ? evs : [e])) {
    const p = toMaze(ev), q = s.pts[s.pts.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) * cs >= 1) s.pts.push(p);
  }
  if (s.pts.length > from) paintStroke(s, from);
  showRing(e, s);
});

function endStroke(e) {
  const s = live.get(e.pointerId);
  if (!s) return;
  live.delete(e.pointerId);
  history.push(s);
  if (!live.size) ring.classList.add('hidden');
  updateButtons();
}
drawCanvas.addEventListener('pointerup', endStroke);
drawCanvas.addEventListener('pointercancel', endStroke);
// Ingen meny eller forstørrelsesglass ved langt trykk
drawCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (e.target === drawCanvas) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- knapper ----------
const toolbar = document.getElementById('toolbar');
const eraserBtn = document.getElementById('eraserBtn');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const solveBtn = document.getElementById('solveBtn');
const swatches = COLORS.map((c, i) => {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.style.background = c;
  b.setAttribute('aria-label', 'Farge ' + (i + 1));
  b.addEventListener('click', () => { tool = 'pen'; color = c; updateButtons(); });
  toolbar.insertBefore(b, eraserBtn);
  return b;
});
eraserBtn.addEventListener('click', () => { tool = 'eraser'; updateButtons(); });
undoBtn.addEventListener('click', () => { history.pop(); redrawStrokes(); });
clearBtn.addEventListener('click', () => {
  if (visibleStrokes().length) { history.push({ kind: 'clear' }); redrawStrokes(); }
});
solveBtn.addEventListener('click', () => { showSolution = !showSolution; drawMaze(); updateButtons(); });
document.getElementById('newBtn').addEventListener('click', openDialog);

function updateButtons() {
  swatches.forEach((b, i) => b.classList.toggle('on', tool === 'pen' && color === COLORS[i]));
  eraserBtn.classList.toggle('on', tool === 'eraser');
  solveBtn.classList.toggle('on', showSolution);
  undoBtn.disabled = !history.length;
  clearBtn.disabled = !visibleStrokes().length;
}

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoBtn.click(); }
  else if (e.key === 'Escape' && maze) closeDialog();
});

// ---------- vanskelighet og ny labyrint ----------
const levelsEl = document.getElementById('levels');
const closeBtn = document.getElementById('closeDialog');
const levelBtns = LEVELS.map((L, i) => {
  const b = document.createElement('button');
  b.className = 'level';
  const cv = document.createElement('canvas');
  cv.width = cv.height = 192;
  drawPreview(cv.getContext('2d'), 192, Math.min(L.n, 12), 11 + i * 7, { wall: L.n > 10 ? 0.2 : 0.16 });
  b.append(cv);
  b.insertAdjacentHTML('beforeend',
    `<span style="font-size:26px">${L.icon}</span><b>${L.name}</b><span class="stars">${'⭐'.repeat(i + 1)}</span>`);
  b.addEventListener('click', () => { level = i; store.set('labyrint-level', String(i)); newMaze(); closeDialog(); });
  levelsEl.append(b);
  return b;
});

function openDialog() {
  levelBtns.forEach((b, i) => b.classList.toggle('current', i === level));
  closeBtn.classList.toggle('hidden', !maze);
  dialog.classList.remove('hidden');
}
function closeDialog() { dialog.classList.add('hidden'); }
closeBtn.addEventListener('click', closeDialog);
dialog.addEventListener('click', (e) => { if (e.target === dialog && maze) closeDialog(); });

function newMaze() {
  const r = board.getBoundingClientRect();
  const L = LEVELS[level];
  const aspect = Math.max(r.width, 1) / Math.max(r.height, 1);
  let cols, rows;
  if (aspect >= 1) { rows = L.n; cols = Math.min(Math.round(L.n * 2.2), Math.max(L.n, Math.round(L.n * aspect))); }
  else { cols = L.n; rows = Math.min(Math.round(L.n * 2.2), Math.max(L.n, Math.round(L.n / aspect))); }
  maze = makeMaze(cols, rows, L.mix);
  let t; do { t = THEMES[Math.floor(Math.random() * THEMES.length)]; } while (t === theme);
  theme = t;
  history = []; live.clear(); showSolution = false;
  layout();
}

let lastLandscape = null;
function onResize() {
  const r = board.getBoundingClientRect();
  const landscape = r.width >= r.height;
  // Snur man skjermen før man har tegnet, lages en ny labyrint som passer bedre.
  if (maze && lastLandscape !== null && landscape !== lastLandscape && !visibleStrokes().length) newMaze();
  else layout();
  lastLandscape = landscape;
}
window.addEventListener('resize', onResize);
if (window.ResizeObserver) new ResizeObserver(onResize).observe(board);

// for verktøy (app-ikon og test)
window.LAB = {
  drawPreview, makeMaze, solution,
  get maze() { return maze; }, get history() { return history; }, get level() { return level; },
};

layout();
lastLandscape = BW >= BH;
updateButtons();
openDialog();

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
