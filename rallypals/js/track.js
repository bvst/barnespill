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
    const nearestIdxNear = (x, y, around) => {
      let best = around, bd = Infinity;
      for (let d = -80; d <= 80; d++) {
        const k = (around + d + N) % N;
        const v = (x - s[k].x) ** 2 + (y - s[k].y) ** 2;
        if (v < bd) { bd = v; best = k; }
      }
      return best;
    };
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

    // ---- stunt sections: loop-the-loops and wall-rides (banked turns) ----
    // special[k]: 0 normal, 1 tunnel, 2 wall-ride, 3 loop. Cars can't leave the
    // road in special sections (there are walls), see Race.trackPos.
    T.special = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (T.tunnel[k]) T.special[k] = 1;
    T.loops = [];
    for (const l of def.loops || []) {
      const R = l.radius || 170;
      const D = 4 * R;                       // straight road length the loop sits on
      const ls = nearestIdx(l.at[0], l.at[1]);
      const n = Math.round(D / main.step);
      const le = (ls + n) % N;
      for (let k = 0; k <= n; k++) T.special[(ls + k) % N] = 3;
      // shape of the loop in 3D (see render3d.js): forward g, up h, sideways q
      const K = 1.9 * R, Q = (W + 30) / 1.56;
      let Lc = 0, prev = null;
      for (let i = 0; i <= 400; i++) {
        const w = i / 400, a = Math.PI * 2 * w;
        const pt = [D * w + K * Math.sin(a), R * (1 - Math.cos(a)), -Q * Math.sin(a)];
        if (prev) Lc += Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]);
        prev = pt;
      }
      const o = s[ls];
      T.loops.push({ ls, le, n, R, D, K, Q, Lc, ox: o.x, oy: o.y, dx: o.tx, dy: o.ty });
    }
    T.banks = [];
    for (const b of def.banks || []) {
      const bs = nearestIdx(b.from[0], b.from[1]);
      const be = nearestIdx(b.to[0], b.to[1]);
      const n = (be - bs + N) % N;
      // tilt towards the inside of the turn
      let turn = 0;
      for (let k = 0; k < n; k++) {
        const p = s[(bs + k) % N], q = s[(bs + k + 1) % N];
        turn += p.tx * q.ty - p.ty * q.tx;
      }
      for (let k = 0; k <= n; k++) if (!T.special[(bs + k) % N]) T.special[(bs + k) % N] = 2;
      // the outside edge of the turn goes up, so the road faces the centre of the turn
      T.banks.push({ bs, be, n, angle: (b.angle || 75) * Math.PI / 180, sign: turn >= 0 ? -1 : 1 });
    }
    // Loops: the 3D road is longer (Lc) than the 2D road under it (D). For a
    // 2D position x (0..1 along the loop) this is how many 3D units one 2D
    // unit is; the race slows the car by this much so it doesn't race round.
    T.loopAt = function (car) {
      for (const l of T.loops) {
        if (((car.idx - l.ls + N) % N) > l.n) continue;
        const x = RG.clamp(((car.x - l.ox) * l.dx + (car.y - l.oy) * l.dy) / l.D, 0, 1);
        const ratio = l.Lc / l.D + (1 - l.Lc / l.D) * Math.cos(2 * Math.PI * x);
        return { l, x, ratio };
      }
      return null;
    };

    // bank angle at a sample (0 outside wall-rides), eased in and out
    T.bankAt = function (k) {
      for (const b of T.banks) {
        const d = (k - b.bs + N) % N;
        if (d <= b.n) {
          const f = d / b.n;
          const e = f < 0.25 ? f / 0.25 : f > 0.75 ? (1 - f) / 0.25 : 1;
          return b.sign * b.angle * (e * e * (3 - 2 * e));
        }
      }
      return 0;
    };

    // ---- shortcuts: dirt roads that leave the main road and join it later ----
    const makeShortcut = (a, b, via, width) => {
      const sa = s[a], sb = s[b];
      const ctrl = [[sa.x - sa.tx * 300, sa.y - sa.ty * 300], [sa.x, sa.y]]
        .concat(via, [[sb.x, sb.y], [sb.x + sb.tx * 300, sb.y + sb.ty * 300]]);
      const c = sampleCurve(ctrl, false);
      return { a, b, s: c.s, N: c.N, length: c.length, path: c.path, width, bbox: bboxOf(c.s) };
    };
    for (const sc of def.shortcuts || []) {
      const obj = makeShortcut(nearestIdx(sc.from[0], sc.from[1]), nearestIdx(sc.to[0], sc.to[1]), sc.via, sc.width);
      T.shortcuts.push(obj);
      for (const f of sc.oil || []) {
        const p = obj.s[Math.floor(f * (obj.N - 1))];
        T.oil.push({ x: p.x, y: p.y, a: 0, seed: Math.floor(f * 1000) + 7 });
      }
    }
    // extra shortcuts found automatically: places where the road makes a big
    // detour and a dirt road can cut across without touching anything else
    if (def.autoShortcuts) {
      const SW = 140;
      const busy = (k, pad) => {
        for (let d = -pad; d <= pad; d++) if (T.special[(k + d + N) % N] || T.gap[(k + d + N) % N]) return true;
        return false;
      };
      const startPad = Math.round(500 / main.step);
      const cands = [];
      for (let a = startPad; a < N; a += 5) {
        for (let arc = 1000; arc <= 4200; arc += 40) {
          const b = a + Math.round(arc / main.step);
          if (b >= N - startPad) break;
          const pa = s[a], pb = s[b];
          const cx = pb.x - pa.x, cy = pb.y - pa.y, chord = Math.hypot(cx, cy);
          if (chord < 380 || chord > arc * 0.72 || arc - chord < 380) continue;
          if ((pa.tx * cx + pa.ty * cy) / chord < 0.1 || (pb.tx * cx + pb.ty * cy) / chord < 0.1) continue;
          cands.push({ a, b, saving: arc - chord * 1.15 });
        }
      }
      cands.sort((p, q) => q.saving - p.saving);
      const ends = T.shortcuts.flatMap((sc) => [sc.a, sc.b]);
      const farFromEnds = (k) => ends.every((e) => Math.min((k - e + N) % N, (e - k + N) % N) * main.step > 700);
      let made = 0;
      for (const c of cands) {
        if (made >= def.autoShortcuts) break;
        if (!farFromEnds(c.a) || !farFromEnds(c.b) || busy(c.a, 30) || busy(c.b, 30)) continue;
        // don't let a shortcut skip a jump, loop, wall-ride or tunnel
        let skipsStunt = false;
        for (let k = c.a; k <= c.b && !skipsStunt; k++) if (T.special[k] || T.gap[k]) skipsStunt = true;
        if (skipsStunt) continue;
        const sc = makeShortcut(c.a, c.b, [], SW);
        // the dirt road must stay clear of every other road, water and stunt part
        const need = W / 2 + SW / 2 + 45;
        const skip = Math.round((W / 2 + SW + 260) / main.step);
        let ok = true;
        let prevA = null;
        for (let i = 0; i < sc.N && ok; i += 2) {
          const q = sc.s[i];
          const ang = Math.atan2(q.ty, q.tx);
          if (prevA != null && Math.abs(RG.wrapAngle(ang - prevA)) > 0.11) ok = false; // no hairpins
          prevA = ang;
          if (T.inSea(q.x, q.y) || T.inJumpWater(q.x, q.y)) ok = false;
          for (let k = 0; k < N && ok; k += 2) {
            const nearEnd = Math.min(Math.abs(k - c.a), Math.abs(k - c.b)) < skip;
            if (nearEnd) continue;
            if ((q.x - s[k].x) ** 2 + (q.y - s[k].y) ** 2 < need * need) ok = false;
          }
          for (const o of T.shortcuts) {
            for (let k = 0; k < o.N && ok; k += 3) {
              if ((q.x - o.s[k].x) ** 2 + (q.y - o.s[k].y) ** 2 < (SW + 80) ** 2) ok = false;
            }
          }
        }
        if (!ok) continue;
        T.shortcuts.push(sc);
        ends.push(c.a, c.b);
        made++;
      }
    }

    // ---- hedges hide the shortcut entrances; lobsters live in them ----
    T.hedges = [];
    T.lobsterHomes = [];
    const lr = RG.rng(900 + index);
    T.shortcuts.forEach((sc, si) => {
      let k0 = 0;
      while (k0 < sc.N - 1) {
        const q = sc.s[k0], m = s[nearestIdxNear(q.x, q.y, sc.a)];
        if (Math.hypot(q.x - m.x, q.y - m.y) > W / 2 + 46) break;
        k0++;
      }
      // a short open stretch of sandy path first, so you can see where it goes
      const rows = [k0 + 7, k0 + 12];
      for (const k of rows) {
        const q = sc.s[Math.min(sc.N - 1, k)];
        for (const f of [-0.36, 0, 0.36]) {
          const lat = f * sc.width + (lr() - 0.5) * 12;
          T.hedges.push({ x: q.x - q.ty * lat, y: q.y + q.tx * lat, r: 34, sc: si });
        }
      }
      sc.k0 = k0;
      const q = sc.s[Math.min(sc.N - 1, k0 + 10)];
      for (let i = 0; i < 9; i++) {
        const lat = (lr() - 0.5) * sc.width * 0.9, fw = (lr() - 0.5) * 50;
        T.lobsterHomes.push({ x: q.x - q.ty * lat + q.tx * fw, y: q.y + q.tx * lat + q.ty * fw });
      }
    });
    // more lobsters walking on the beach
    if (T.sea.length) {
      for (let i = 0; i < 26; i++) {
        for (let t = 0; t < 40; t++) {
          const p = s[Math.floor(lr() * N)];
          const side = lr() < 0.5 ? -1 : 1, off = W / 2 + 80 + lr() * 300;
          const x = p.x - p.ty * off * side, y = p.y + p.tx * off * side;
          if (T.inSea(x, y) || T.inJumpWater(x, y)) continue;
          T.lobsterHomes.push({ x, y, beach: true });
          break;
        }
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
