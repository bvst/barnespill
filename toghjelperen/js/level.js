'use strict';
/* Toghjelperen – lager kartet til en strekning: sporet fra by til by, elver, fjell, veier,
 * pynt, og hvilke biter som mangler. Samme strekning blir alltid lik (fast frø). */
(function () {
const TH = (typeof window !== 'undefined' ? window : globalThis).TH;

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Retninger: 0 = øst, 1 = sør, 2 = vest, 3 = nord
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const dirTo = (a, b) => (b.x > a.x ? 0 : b.x < a.x ? 2 : b.y > a.y ? 1 : 3);

// Hvilken bit og hvilken vei: rett (rot 0 = øst–vest, 1 = nord–sør), sving (rot r binder retning r og r+1)
function shape(a, b) {
  if ((a + 2) % 4 === b) return { kind: 'straight', rot: a % 2 };
  return { kind: 'curve', rot: (a + 1) % 4 === b ? a : b };
}

function build(spec, seed) {
  const R = rng(seed);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const { w, h } = spec, bands = spec.bands || 1;
  const bandRows = Math.floor((h - 1) / bands) - 1;
  const bandTop = (b) => 1 + b * (bandRows + 1);

  // Elver og veier går rett ned gjennom hele kartet. Der må sporet gå rett fram.
  const globalCols = [];
  const far = (x, d) => globalCols.every((g) => Math.abs(g - x) >= d);
  const takeCols = (n) => {
    const out = [];
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) {
      const x = ri(2, w - 3);
      if (!far(x, 3)) continue;
      globalCols.push(x); out.push(x); i++;
    }
    return out;
  };
  const rivers = takeCols(spec.river || 0), roads = takeCols(spec.road || 0);
  // Fjell ligger i ett av beltene. Der går sporet rett gjennom i en tunnel.
  const mountains = [];
  for (let i = 0, tries = 0; i < (spec.mountain || 0) && tries < 300; tries++) {
    const b = (i + (tries > 100 ? tries : 0)) % bands, len = 2, x0 = ri(2, w - 2 - len);
    if (!far(x0 - 1, 2) || !far(x0, 2) || !far(x0 + len - 1, 2) || !far(x0 + len, 2)) continue;
    if (mountains.some((m) => m.band === b && Math.abs(m.x0 - x0) < len + 3)) continue;
    mountains.push({ band: b, x0, x1: x0 + len - 1 }); i++;
  }
  const noTurn = (b, x) => globalCols.includes(x) || mountains.some((m) => m.band === b && x >= m.x0 - 0 && x <= m.x1);

  // Sporet: fram og tilbake over kartet, ett belte av gangen, med svinger opp og ned underveis.
  const cells = [];
  let r = ri(bandTop(0), bandTop(0) + bandRows - 1);
  let x = 0;
  cells.push({ x, y: r, band: 0 });
  for (let b = 0; b < bands; b++) {
    const d = b % 2 ? -1 : 1, end = d > 0 ? w - 1 : 0, start = d > 0 ? 0 : w - 1;
    let since = 0;
    while (x !== end) {
      x += d; cells.push({ x, y: r, band: b }); since++;
      const fromStart = Math.abs(x - start), toEnd = Math.abs(end - x);
      if (since >= 2 && fromStart >= 2 && toEnd >= 2 && !noTurn(b, x) && R() < spec.turn) {
        let r2 = r;
        while (r2 === r) r2 = ri(bandTop(b), bandTop(b) + bandRows - 1);
        const s = r2 > r ? 1 : -1;
        while (r !== r2) { r += s; cells.push({ x, y: r, band: b }); }
        since = 0;
      }
    }
    if (b < bands - 1) {
      const r2 = ri(bandTop(b + 1), bandTop(b + 1) + bandRows - 1);
      while (r !== r2) { r += 1; cells.push({ x, y: r, band: b + 1 }); }
    }
  }
  // Bitene i sporet
  const path = cells.map((c, i) => {
    const prev = cells[i - 1], next = cells[i + 1];
    let a = prev ? dirTo(c, prev) : (dirTo(c, next) + 2) % 4;
    let b = next ? dirTo(c, next) : (dirTo(c, prev) + 2) % 4;
    const sh = shape(a, b);
    let type = sh.kind;
    if (i === 0 || i === cells.length - 1) type = 'station';
    else if (type === 'straight' && sh.rot === 0) {
      if (rivers.includes(c.x)) type = 'bridge';
      else if (roads.includes(c.x)) type = 'cross';
      else if (mountains.some((m) => m.band === c.band && c.x >= m.x0 && c.x <= m.x1 && (m.y = c.y, true))) type = 'tunnel';
    }
    return { x: c.x, y: c.y, a, b, kind: sh.kind, rot: sh.rot, type, missing: false, locked: true, cur: sh.rot };
  });
  // Lengden langs sporet (en sving er kortere enn en rett skinne)
  let s = 0;
  for (const t of path) { t.s = s; t.len = t.kind === 'curve' ? Math.PI / 4 : 1; s += t.len; }

  // Hva mangler? Aldri to hull ved siden av hverandre, og spredt utover hele sporet.
  const n = path.length;
  const allowed = (t) => !spec.only || spec.only.includes(t.type);
  const free = (i) => i >= 2 && i <= n - 2 && path[i].type !== 'station' && !path[i].missing &&
    !path[i - 1].missing && !(path[i + 1] && path[i + 1].missing);
  const take = (i) => { path[i].missing = true; path[i].locked = false; };
  const pairs = spec.pairs || 0;
  let left = Math.min(spec.miss, Math.floor((n - 3) / 2)) - pairs;
  for (const type of spec.need || []) {
    const c = path.map((t, i) => i).filter((i) => path[i].type === type && free(i));
    if (c.length && left > 0) { take(pick(c)); left--; }
  }
  const segs = left;
  for (let k = 0; k < segs; k++) {
    const i0 = 2 + Math.floor((n - 3) * k / segs), i1 = 2 + Math.floor((n - 3) * (k + 1) / segs) - 1;
    const c = [];
    for (let i = i0; i <= i1; i++) if (free(i) && allowed(path[i])) c.push(i);
    if (c.length) { take(pick(c)); left--; }
  }
  for (let tries = 0; left > 0 && tries < 400; tries++) {
    const i = ri(2, n - 2);
    if (free(i) && allowed(path[i])) { take(i); left--; }
  }
  // To hull etter hverandre (men aldri tre)
  for (let k = 0, tries = 0; k < pairs && tries < 600; tries++) {
    const i = ri(3, n - 2), t = path[i];
    if (t.missing || t.type === 'station' || !path[i - 1].missing || path[i - 2].missing || path[i + 1].missing || (path[i + 2] && path[i + 2].missing)) continue;
    take(i); k++;
  }

  // Bakken: vann, vei og fjell
  const terr = [];
  for (let y = 0; y < h; y++) { terr.push([]); for (let xx = 0; xx < w; xx++) terr[y].push(rivers.includes(xx) ? 'water' : roads.includes(xx) ? 'road' : 'grass'); }
  for (const m of mountains) for (let y = m.y - 1; y <= m.y + 1; y++) for (let xx = m.x0; xx <= m.x1; xx++) if (terr[y]) terr[y][xx] = 'rock';
  const onPath = {};
  path.forEach((t, i) => { onPath[t.x + ',' + t.y] = i; });
  const first = path[0], last = path[n - 1];
  const stations = [{ x: first.x, y: first.y, name: spec.from }, { x: last.x, y: last.y, name: spec.to }];

  // Pynt: hus rundt byene, og trær, busker, steiner og dyr ellers
  const T = {
    green: [['tree', 5], ['bush', 2], ['flowers', 3], ['sheep', 1], ['house', 1], ['pond', 0.5], ['hay', 1], ['', 7]],
    forest: [['pine', 8], ['tree', 3], ['bush', 2], ['rock', 1], ['cabin', 0.7], ['flowers', 1], ['pond', 0.5], ['', 4]],
    highland: [['rock', 3], ['bush', 3], ['sheep', 2], ['pine', 2], ['flowers', 2], ['cabin', 0.7], ['pond', 0.6], ['', 8]],
    snow: [['pine', 5], ['rock', 2], ['snowman', 0.8], ['cabin', 1], ['drift', 3], ['', 8]],
    plain: [['tree', 4], ['windmill', 1.3], ['hay', 2], ['flowers', 3], ['bush', 2], ['house', 1.5], ['sheep', 1], ['pond', 0.5], ['', 7]],
    desert: [['cactus', 3], ['rock', 3], ['camel', 1.3], ['palm', 1.6], ['pond', 0.4], ['bush', 1], ['', 9]],
    jungle: [['palm', 6], ['tree', 3], ['bush', 3], ['elephant', 1.1], ['temple', 0.9], ['flowers', 2], ['pond', 0.6], ['', 5]],
  }[spec.theme || 'green'];
  const total = T.reduce((a, e) => a + e[1], 0);
  const decor = [];
  for (let y = -1; y <= h; y++) for (let xx = -2; xx <= w + 1; xx++) {
    const inside = y >= 0 && y < h && xx >= 0 && xx < w;
    if (inside && (terr[y][xx] !== 'grass' || onPath[xx + ',' + y] != null)) continue;
    if (!inside && (rivers.includes(xx) || roads.includes(xx) || y === first.y || y === last.y)) continue;
    if (stations.some((st) => st.x === xx && st.y - 1 === y)) continue;
    const near = Math.min(...stations.map((st) => Math.hypot(st.x - xx, st.y - y)));
    let kind = '';
    if (near < 2.6 && R() < 0.62) kind = 'house';
    else { let k = R() * total; for (const e of T) { k -= e[1]; if (k <= 0) { kind = e[0]; break; } } }
    if (kind) decor.push({ kind, x: xx, y, v: R(), u: R() });
  }
  return { spec, w, h, path, total: s, terr, rivers, roads, mountains, stations, decor, onPath,
    types: TH.TYPES.filter((ty) => path.some((t) => t.missing && t.type === ty)) };
}

// Prøver flere frø til strekningen har det den skal ha (nok svinger, og alle bitene som skal mangle).
TH.makeLevel = function (spec) {
  let best = null;
  for (let k = 0; k < 60; k++) {
    const lv = build(spec, spec.seed * 1000 + k);
    const miss = lv.path.filter((t) => t.missing);
    const ok = miss.length === spec.miss && (spec.need || []).every((ty) => miss.some((t) => t.type === ty)) &&
      (spec.turn === 0 || lv.path.filter((t) => t.kind === 'curve').length >= 2 * (spec.bands || 1) + 2) &&
      lv.mountains.length === (spec.mountain || 0);
    if (ok) return lv;
    if (!best || miss.length > best.path.filter((t) => t.missing).length) best = lv;
  }
  return best;
};

// Hvor på kartet er punktet som ligger s ruter ute i sporet?
TH.posAt = function (lv, s) {
  const p = lv.path;
  if (s <= 0) { const t = p[0]; return { x: t.x + 0.5 + DX[t.a] * (0.5 - s), y: t.y + 0.5 + DY[t.a] * (0.5 - s) }; }
  if (s >= lv.total) { const t = p[p.length - 1], e = s - lv.total; return { x: t.x + 0.5 + DX[t.b] * (0.5 + e), y: t.y + 0.5 + DY[t.b] * (0.5 + e) }; }
  let lo = 0, hi = p.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (p[m].s <= s) lo = m; else hi = m - 1; }
  const t = p[lo], u = (s - t.s) / t.len, cx = t.x + 0.5, cy = t.y + 0.5;
  if (t.kind === 'straight') return { x: cx + DX[t.a] * 0.5 * (1 - 2 * u), y: cy + DY[t.a] * 0.5 * (1 - 2 * u) };
  const kx = cx + (DX[t.a] + DX[t.b]) * 0.5, ky = cy + (DY[t.a] + DY[t.b]) * 0.5;   // hjørnet svingen går rundt
  const a0 = Math.atan2(cy + DY[t.a] * 0.5 - ky, cx + DX[t.a] * 0.5 - kx);
  let da = Math.atan2(cy + DY[t.b] * 0.5 - ky, cx + DX[t.b] * 0.5 - kx) - a0;
  if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
  return { x: kx + Math.cos(a0 + da * u) * 0.5, y: ky + Math.sin(a0 + da * u) * 0.5 };
};
TH.shape = shape;
if (typeof module !== 'undefined') module.exports = TH;
})();
