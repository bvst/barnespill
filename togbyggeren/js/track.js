'use strict';
/* Togbyggeren – sporene: hvordan skinnebitene henger sammen, og hvordan et tog følger dem. */
(function () {
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const OPP = (e) => (e + 2) % 4;
const EDGE = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];
const CORNER = { '01': [1, 0], '12': [1, 1], '23': [0, 1], '03': [0, 0] };

function terrain(c, r) {
  if (c < 0 || r < 0 || c >= TB.COLS || r >= TB.ROWS) return null;
  return TB.MAP[r][c];
}
function isBuilding(ch) { return !!TB.BUILDINGS[ch]; }

// ---------- Geometri for én rute i en rute (enhetskoordinater 0..1) ----------
function routeLen(a, b) {
  if (a === b) return 0.5;
  if (OPP(a) === b) return 1;
  return Math.PI / 4;
}
// Punkt og retning (vinkel) i avstand t fra kanten a, på vei mot b.
function routePoint(a, b, t) {
  const len = routeLen(a, b);
  const u = Math.max(0, Math.min(1, t / len));
  const s = EDGE[a];
  if (a === b) {
    // blindspor: fra kanten og inn mot midten
    const ix = 0.5 - s[0], iy = 0.5 - s[1];
    const n = Math.hypot(ix, iy);
    return { x: s[0] + ix / n * 0.5 * u, y: s[1] + iy / n * 0.5 * u, ang: Math.atan2(iy, ix) };
  }
  const e = EDGE[b];
  if (OPP(a) === b) return { x: s[0] + (e[0] - s[0]) * u, y: s[1] + (e[1] - s[1]) * u, ang: Math.atan2(e[1] - s[1], e[0] - s[0]) };
  const key = a < b ? '' + a + b : '' + b + a;
  const k = CORNER[key];
  const t0 = Math.atan2(s[1] - k[1], s[0] - k[0]);
  let d = Math.atan2(e[1] - k[1], e[0] - k[0]) - t0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const th = t0 + d * u;
  return { x: k[0] + Math.cos(th) * 0.5, y: k[1] + Math.sin(th) * 0.5, ang: th + Math.sign(d) * Math.PI / 2 };
}

// ---------- Brettet ----------
// board[r][c] = null eller { routes: [[a,b],...], kind: 'track'|'station'|'end', state: 0|1 }
function emptyBoard() { const b = []; for (let r = 0; r < TB.ROWS; r++) b.push(new Array(TB.COLS).fill(null)); return b; }
function at(board, c, r) { return c < 0 || r < 0 || c >= TB.COLS || r >= TB.ROWS ? null : board[r][c]; }
function ends(p) {
  const s = new Set();
  for (const [a, b] of p.routes) { s.add(a); s.add(b); }
  return [...s];
}
function hasEnd(p, e) { return !!p && p.routes.some(([a, b]) => a === e || b === e); }
function isSwitch(p) {
  if (!p || p.routes.length !== 2) return false;
  const [r1, r2] = p.routes;
  return shared(r1, r2) != null;
}
function shared(r1, r2) {
  for (const x of r1) if (r2.includes(x)) return x;
  return null;
}
function rotatePiece(p, k) {
  return Object.assign({}, p, { routes: p.routes.map(([a, b]) => [(a + k) % 4, (b + k) % 4]) });
}
function makePiece(def, rot) {
  return rotatePiece({ routes: def.routes.map((r) => r.slice()), kind: def.kind || 'track', state: 0 }, rot || 0);
}
function sameRoutes(p, q) {
  const norm = (x) => x.routes.map(([a, b]) => (a < b ? a + ',' + b : b + ',' + a)).sort().join('|');
  return norm(p) === norm(q);
}

// Er bitene lov å legge her? Returnerer null hvis ja, ellers navnet på taleklippet som forklarer hvorfor ikke.
function whyNot(p, c, r) {
  const t = terrain(c, r);
  if (t == null) return 'cant_build';
  if (isBuilding(t) || t === 'w') return 'cant_build';
  if (t === '~') {
    if (p.kind !== 'track' || p.routes.length !== 1 || !sameRoutes(p, { routes: [[1, 3]] })) return 'water_straight';
  }
  if (t === '=') {
    if (p.kind === 'end' || !p.routes.every(([a, b]) => (a === 0 && b === 2) || (a === 2 && b === 0))) return 'road_straight';
  }
  return null;
}

// Hvilken bygning hører en stasjon til? (en bygning rett ved siden av)
function stationBuilding(c, r) {
  for (let e = 0; e < 4; e++) {
    const t = terrain(c + DX[e], r + DY[e]);
    if (t && isBuilding(t)) return { ch: t, side: e };
  }
  return null;
}

// Hvor godt passer bitene sammen med naboene?
function fitScore(board, p, c, r) {
  let s = 0;
  for (const e of ends(p)) {
    const n = at(board, c + DX[e], r + DY[e]);
    if (n && hasEnd(n, OPP(e))) s += 3;
    else if (n) s -= 1;
    else if (terrain(c + DX[e], r + DY[e]) == null) s -= 0.5;
  }
  if (p.kind === 'station') {
    const sb = stationBuilding(c, r);
    if (sb && !hasEnd(p, sb.side)) s += 2;
  }
  return s;
}
// Velger den vridningen som passer best (og som er lov).
function bestRotation(board, def, c, r, prefer) {
  let best = null, bestS = -1e9;
  for (let k = 0; k < 4; k++) {
    const p = makePiece(def, k);
    if (whyNot(p, c, r)) continue;
    const s = fitScore(board, p, c, r) + (k === prefer ? 0.25 : 0);
    if (s > bestS) { bestS = s; best = p; }
  }
  return best;
}
// Neste lovlige vridning (når man trykker på en bit).
function nextRotation(p, c, r) {
  for (let k = 1; k <= 4; k++) {
    const q = Object.assign(rotatePiece(p, k), { state: p.state });
    if (!whyNot(q, c, r) && (k === 4 || !sameRoutes(q, p))) return k === 4 ? null : q;
  }
  return null;
}
// Åpne ender: der skinnene ikke henger sammen med noe.
function openEnds(board) {
  const out = [];
  for (let r = 0; r < TB.ROWS; r++) for (let c = 0; c < TB.COLS; c++) {
    const p = board[r][c];
    if (!p) continue;
    for (const e of ends(p)) {
      if (p.kind === 'end') continue;
      const n = at(board, c + DX[e], r + DY[e]);
      if (!hasEnd(n, OPP(e))) out.push({ c, r, e });
    }
  }
  return out;
}

// Når man tegner skinner med fingeren: legg til ruten [a,b] i ruta, og lag sporveksel eller kryss hvis det passer.
function mergeRoute(old, a, b) {
  const nr = [a, b];
  if (!old) return { routes: [nr], kind: 'track', state: 0 };
  if (old.kind !== 'track') return old;   // stasjoner og buffere får være i fred
  if (old.routes.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return old;
  if (old.routes.length === 1) {
    const o = old.routes[0];
    const sh = shared(o, nr);
    if (sh != null) {
      // to ruter med felles kant: sporveksel, med den nye ruten som valgt vei
      const oa = o[0] === sh ? o : [o[1], o[0]];
      const na = nr[0] === sh ? nr : [nr[1], nr[0]];
      if (oa[1] === na[1]) return old;
      return { routes: [oa, na], kind: 'track', state: 1 };
    }
    return { routes: [o, nr], kind: 'track', state: 0 };
  }
  return { routes: [nr], kind: 'track', state: 0 };
}

// Hvilken rute tar et tog som kommer inn i bitene p ved kanten e? Returnerer {route, trailing}
function pickRoute(p, e) {
  if (!p) return null;
  const cands = p.routes.map((r, i) => ({ r, i })).filter(({ r }) => r[0] === e || r[1] === e);
  if (!cands.length) return null;
  if (cands.length === 1) {
    const { r, i } = cands[0];
    const out = r[0] === e ? r[1] : r[0];
    return { a: e, b: out, idx: i, trailing: isSwitch(p) };
  }
  const { r, i } = cands.find((x) => x.i === p.state) || cands[0];
  return { a: e, b: r[0] === e ? r[1] : r[0], idx: i, trailing: false };
}

// ---------- Et tog på sporet ----------
// segs: liste med { c, r, a, b, len } fra bakerst til fremst. head = avstand fra starten av segs[0].
function makeSeg(c, r, a, b) { return { c, r, a, b, len: routeLen(a, b) }; }
function pointAt(segs, d) {
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= acc + s.len || i === segs.length - 1) {
      const t = Math.max(0, d - acc);
      const p = s.out ? routePoint(s.a, s.b, s.len - t) : routePoint(s.a, s.b, t);
      return { x: s.c + p.x, y: s.r + p.y, ang: s.out ? p.ang + Math.PI : p.ang, seg: s, i };
    }
    acc += s.len;
  }
  return null;
}
function totalLen(segs) { let t = 0; for (const s of segs) t += s.len; return t; }

// Snu toget: bakerste vogn blir fremst.
function reverse(train) {
  const segs = train.segs;
  const tot = totalLen(segs);
  const tail = train.head - train.length;
  const rev = [];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const n = makeSeg(s.c, s.r, s.b, s.a);
    if (s.a === s.b) n.out = !s.out;
    rev.push(n);
  }
  train.segs = rev;
  train.head = tot - Math.max(0, tail);
  trim(train);
}
// Fjern ruter langt bak toget.
function trim(train) {
  while (train.segs.length > 1) {
    const first = train.segs[0].len;
    if (train.head - train.length - first > 0.6) { train.segs.shift(); train.head -= first; }
    else break;
  }
}
// Rutene toget står på (for å se om sporet er ledig).
function occupied(train) {
  const out = new Set();
  let acc = 0;
  const from = train.head - train.length;
  for (const s of train.segs) {
    if (acc + s.len > from - 0.02 && acc < train.head + 0.02) out.add(s.c + ',' + s.r);
    acc += s.len;
  }
  return out;
}

// Finn et sted å sette toget: start i ruta (c,r) og gå framover til toget får plass.
function placeOn(board, c, r, length, avoid) {
  const p = at(board, c, r);
  if (!p) return null;
  const tries = [];
  for (const [a, b] of p.routes) { tries.push([a, b]); if (a !== b) tries.push([b, a]); }
  for (const [a, b] of tries) {
    const segs = [makeSeg(c, r, a, b)];
    let tot = segs[0].len, cc = c, rr = r, out = b, guard = 0, ok = true;
    const seen = new Set([c + ',' + r]);
    while (tot < length + 0.3 && guard++ < 60) {
      if (a === b && segs.length === 1) { ok = false; break; }
      const nc = cc + DX[out], nr = rr + DY[out];
      const np = at(board, nc, nr);
      const pick = pickRoute(np, OPP(out));
      if (!pick || pick.a === pick.b) { ok = false; break; }
      if (avoid && avoid.has(nc + ',' + nr)) { ok = false; break; }
      segs.push(makeSeg(nc, nr, pick.a, pick.b));
      seen.add(nc + ',' + nr);
      tot += segs[segs.length - 1].len; cc = nc; rr = nr; out = pick.b;
    }
    if (!ok || tot < length + 0.02) continue;
    return { segs, head: Math.min(tot - 0.01, Math.max(length + 0.01, tot - 0.15)) };
  }
  return null;
}
function segValid(board, s) {
  const p = at(board, s.c, s.r);
  return !!p && p.routes.some(([x, y]) => (x === s.a && y === s.b) || (x === s.b && y === s.a));
}

TB.track = {
  DX, DY, OPP, EDGE, terrain, isBuilding, routeLen, routePoint, emptyBoard, at, ends, hasEnd, isSwitch, shared,
  makePiece, rotatePiece, sameRoutes, whyNot, stationBuilding, bestRotation, nextRotation, openEnds, mergeRoute,
  pickRoute, makeSeg, pointAt, totalLen, reverse, trim, occupied, placeOn, segValid
};
})();
