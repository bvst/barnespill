// Builds a drivable track from a list of control points.
// A track can also have shortcuts: narrow dirt roads that leave the main road
// and join it again further on.
(function (RG) {
  'use strict';
  const STEP = 8; // distance between centre-line samples (world units)

  function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }

  // Centripetal Catmull-Rom (no loops or cusps).
  function cr(p0, p1, p2, p3, t) {
    const k = 0.5;
    const t0 = 0;
    const t1 = t0 + Math.pow(dist(p0, p1), k);
    const t2 = t1 + Math.pow(dist(p1, p2), k);
    const t3 = t2 + Math.pow(dist(p2, p3), k);
    const tt = t1 + (t2 - t1) * t;
    const A1 = mix(p0, p1, (tt - t0) / (t1 - t0));
    const A2 = mix(p1, p2, (tt - t1) / (t2 - t1));
    const A3 = mix(p2, p3, (tt - t2) / (t3 - t2));
    const B1 = mix(A1, A2, (tt - t0) / (t2 - t0));
    const B2 = mix(A2, A3, (tt - t1) / (t3 - t1));
    return mix(B1, B2, (tt - t1) / (t2 - t1));
  }

  // Smooth curve through control points -> evenly spaced samples with tangents.
  function sampleCurve(P, closed) {
    const n = P.length;
    const dense = [];
    const segs = closed ? n : n - 3;
    for (let i = 0; i < segs; i++) {
      const i1 = closed ? i : i + 1;
      const p0 = P[(i1 - 1 + n) % n], p1 = P[i1], p2 = P[(i1 + 1) % n], p3 = P[(i1 + 2) % n];
      for (let j = 0; j < 30; j++) dense.push(cr(p0, p1, p2, p3, j / 30));
    }
    if (!closed) dense.push(P[n - 2]);
    const m = dense.length;
    const segCount = closed ? m : m - 1;
    const cum = [0];
    for (let i = 1; i <= segCount; i++) cum.push(cum[i - 1] + dist(dense[i - 1], dense[i % m]));
    const total = cum[segCount];
    const N = Math.max(2, Math.round(total / STEP));
    const step = total / (closed ? N : N - 1);
    const s = [];
    let j = 0;
    for (let k = 0; k < N; k++) {
      const d = Math.min(k * step, total);
      while (j < segCount - 1 && cum[j + 1] < d) j++;
      const a = dense[j], b = dense[(j + 1) % m];
      const u = (d - cum[j]) / (cum[j + 1] - cum[j] || 1);
      s.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, tx: 0, ty: 0 });
    }
    for (let k = 0; k < N; k++) {
      const a = closed ? s[(k - 1 + N) % N] : s[Math.max(0, k - 1)];
      const b = closed ? s[(k + 1) % N] : s[Math.min(N - 1, k + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      s[k].tx = (b.x - a.x) / l;
      s[k].ty = (b.y - a.y) / l;
    }
    const path = new Path2D();
    path.moveTo(s[0].x, s[0].y);
    for (let k = 1; k < N; k++) path.lineTo(s[k].x, s[k].y);
    if (closed) path.closePath();
    return { s, N, step, length: total, path };
  }

  function pointInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function bboxOf(pts) {
    const bb = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const p of pts) {
      bb.minX = Math.min(bb.minX, p.x); bb.minY = Math.min(bb.minY, p.y);
      bb.maxX = Math.max(bb.maxX, p.x); bb.maxY = Math.max(bb.maxY, p.y);
    }
    return bb;
  }
  const inBB = (bb, x, y) => x >= bb.minX && x <= bb.maxX && y >= bb.minY && y <= bb.maxY;

  RG.buildTrack = function (def, index) {
    const main = sampleCurve(def.points, true);
    const s = main.s, N = main.N;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of s) {
      if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
    }

    const W = def.width;
    const theme = RG.THEMES[def.theme];
    const T = {
      def, index, s, N, step: main.step, length: main.length, width: W, path: main.path, theme,
      bounds: { minX, minY, maxX, maxY },
      boosts: [], oil: [], decos: [], shortcuts: [],
    };

    const at = (t, lat) => {
      const i = Math.floor(((t % 1) + 1) % 1 * N);
      const p = s[i];
      return { i, x: p.x - p.ty * lat * W, y: p.y + p.tx * lat * W, a: Math.atan2(p.ty, p.tx) };
    };
    T.at = at;
    const nearestIdx = (x, y) => {
      let best = 0, bd = Infinity;
      for (let k = 0; k < N; k++) {
        const d = (x - s[k].x) ** 2 + (y - s[k].y) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      return best;
    };
    T.nearestIdx = nearestIdx;
    const tOf = (o) => (o.at ? nearestIdx(o.at[0], o.at[1]) / N : o.t);
    for (const b of def.boosts) T.boosts.push(at(tOf(b), b.lat));
    for (const o of def.oil) T.oil.push(Object.assign(at(tOf(o), o.lat), { seed: Math.floor(tOf(o) * 1000) }));

    // ---- water: the sea (road through it becomes a glass tunnel) ----
    T.sea = [];
    for (const w of def.sea || []) {
      const c = sampleCurve(w, true);
      T.sea.push({ path: c.path, pts: c.s, bbox: bboxOf(c.s) });
    }
    T.inSea = (x, y) => T.sea.some((w) => inBB(w.bbox, x, y) && pointInPoly(x, y, w.pts));

    // ---- jumps: a ramp, then a water channel across the road ----
    T.jumps = [];
    T.gap = new Uint8Array(N);
    for (const j of def.jumps || []) {
      const gs = nearestIdx(j.at[0], j.at[1]);
      const gapN = Math.round(j.gap / main.step);
      const ge = (gs + gapN) % N;
      const L = W / 2 + 260;
      const A = s[gs], B = s[ge];
      const pts = [
        { x: A.x - A.ty * L, y: A.y + A.tx * L }, { x: B.x - B.ty * L, y: B.y + B.tx * L },
        { x: B.x + B.ty * L, y: B.y - B.tx * L }, { x: A.x + A.ty * L, y: A.y - A.tx * L },
      ];
      const path = new Path2D();
      path.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) path.lineTo(pts[i].x, pts[i].y);
      path.closePath();
      for (let k = 0; k <= gapN; k++) T.gap[(gs + k) % N] = 1;
      T.jumps.push({ gs, ge, gapLen: gapN * main.step, rampStart: (gs - Math.round(130 / main.step) + N) % N, pts, path, bbox: bboxOf(pts) });
    }
    T.inJumpWater = (x, y) => T.jumps.some((j) => inBB(j.bbox, x, y) && pointInPoly(x, y, j.pts));

    // road samples inside the sea are a tunnel
    T.tunnel = new Uint8Array(N);
    T.tunnelRuns = [];
    if (T.sea.length) {
      for (let k = 0; k < N; k++) if (!T.gap[k] && T.inSea(s[k].x, s[k].y)) T.tunnel[k] = 1;
      let k = 0;
      while (k < N) {
        if (!T.tunnel[k]) { k++; continue; }
        const start = k;
        while (k < N && T.tunnel[k]) k++;
        const end = k - 1;
        const path = new Path2D();
        path.moveTo(s[start].x, s[start].y);
        for (let i = start + 1; i <= end; i++) path.lineTo(s[i].x, s[i].y);
        T.tunnelRuns.push({ start, end, path });
      }
    }
    // fish swimming in the sea near the tunnel
    T.fish = [];
    if (T.tunnelRuns.length) {
      const fr = RG.rng(55 + index);
      const cols = ['#ffb03b', '#ff6b8b', '#ffe14d', '#7cf0ff', '#b48cf0'];
      for (let i = 0; i < 40; i++) {
        const run = T.tunnelRuns[Math.floor(fr() * T.tunnelRuns.length)];
        const p = s[run.start + Math.floor(fr() * (run.end - run.start))];
        const side = fr() < 0.5 ? -1 : 1, off = W / 2 + 60 + fr() * 380;
        T.fish.push({ x: p.x - p.ty * off * side, y: p.y + p.tx * off * side, r: 30 + fr() * 70, ph: fr() * 6.28, sp: (0.3 + fr() * 0.5) * (fr() < 0.5 ? -1 : 1), c: cols[Math.floor(fr() * cols.length)], size: 0.7 + fr() * 0.6 });
      }
    }

    // shortcuts: leave the main road at `from`, rejoin at `to`
    for (const sc of def.shortcuts || []) {
      const a = nearestIdx(sc.from[0], sc.from[1]);
      const b = nearestIdx(sc.to[0], sc.to[1]);
      const sa = s[a], sb = s[b];
      const ctrl = [[sa.x - sa.tx * 300, sa.y - sa.ty * 300], [sa.x, sa.y]]
        .concat(sc.via, [[sb.x, sb.y], [sb.x + sb.tx * 300, sb.y + sb.ty * 300]]);
      const c = sampleCurve(ctrl, false);
      const bb = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      for (const p of c.s) {
        bb.minX = Math.min(bb.minX, p.x); bb.minY = Math.min(bb.minY, p.y);
        bb.maxX = Math.max(bb.maxX, p.x); bb.maxY = Math.max(bb.maxY, p.y);
      }
      const obj = { a, b, s: c.s, N: c.N, length: c.length, path: c.path, width: sc.width, bbox: bb };
      T.shortcuts.push(obj);
      for (const f of sc.oil || []) {
        const p = c.s[Math.floor(f * (c.N - 1))];
        T.oil.push({ x: p.x, y: p.y, a: 0, seed: Math.floor(f * 1000) + 7 });
      }
    }

    // nearest road distance (coarse, used for placing decorations)
    T.distToCenter = function (x, y) {
      let best = Infinity;
      for (let k = 0; k < N; k += 3) {
        const d = (x - s[k].x) ** 2 + (y - s[k].y) ** 2;
        if (d < best) best = d;
      }
      best = Math.sqrt(best);
      for (const sc of T.shortcuts) {
        for (let k = 0; k < sc.N; k += 3) {
          const d = Math.hypot(x - sc.s[k].x, y - sc.s[k].y) - (W - sc.width) / 2;
          if (d < best) best = d;
        }
      }
      return best;
    };

    // flowering bushes lining the finish line
    if (def.finishBushes) {
      const fb = RG.rng(77 + index);
      for (let d = -300; d <= 300; d += 62) {
        for (const side of [-1, 1]) {
          const p = s[(Math.round(d / main.step) + N) % N];
          const lat = side * (W / 2 + 60 + fb() * 14);
          T.decos.push({ type: 'flowerbush', x: p.x - p.ty * lat, y: p.y + p.tx * lat, r: RG.decoRadius('flowerbush'), v: Math.floor(fb() * 4) });
        }
      }
    }

    // decorations, deterministic per track
    const rnd = RG.rng(1000 + index * 97);
    const pad = 650;
    let tries = 0;
    while (T.decos.length < def.decoCount + (def.finishBushes ? 22 : 0) && tries < def.decoCount * 12) {
      tries++;
      const type = theme.decos[Math.floor(rnd() * theme.decos.length)];
      const r = RG.decoRadius(type);
      const x = minX - pad + rnd() * (maxX - minX + pad * 2);
      const y = minY - pad + rnd() * (maxY - minY + pad * 2);
      const d = T.distToCenter(x, y);
      if (d < W / 2 + 70 + r) continue;
      if (T.inSea(x, y) || T.inJumpWater(x, y)) continue;
      let clash = false;
      for (const o of T.decos) {
        const dx = o.x - x, dy = o.y - y;
        if (dx * dx + dy * dy < (o.r + r) * (o.r + r) * 0.7) { clash = true; break; }
      }
      if (clash) continue;
      T.decos.push({ type, x, y, r, v: Math.floor(rnd() * 4) });
    }
    // draw big flat things (ponds, lava) first
    const flat = { pond: 0, lavapool: 0, flower: 1 };
    T.decos.sort((a, b) => ((a.type in flat ? flat[a.type] : 2) - (b.type in flat ? flat[b.type] : 2)));
    return T;
  };

  const cache = {};
  RG.getTrack = function (index) {
    if (!cache[index]) cache[index] = RG.buildTrack(RG.TRACKS[index], index);
    return cache[index];
  };
})(window.RG);
