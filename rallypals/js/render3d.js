// 3D view (three.js): the camera follows behind the car, like a kart game.
// The race logic stays 2D (x, y on the ground); this file lifts it into 3D:
// roads, loops (upside down), wall-rides (sideways), tunnel, ramps, trees,
// lobsters and the cars themselves.
(function (RG) {
  'use strict';
  const THREE = window.THREE;

  RG.has3D = (function () {
    try {
      if (!THREE) return false;
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  })();
  if (!RG.has3D) return;
  // treat colours as normal (sRGB) colours, so they look like the 2D drawings
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const ROAD_Y = 1.5;
  const TUNNEL_DEPTH = 175;
  const RAMP_H = 34;
  const SEA_FLOOR = -260;

  function canvasTex(canvas, repeat) {
    const t = new THREE.CanvasTexture(canvas);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }
  function makeCanvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return c;
  }
  const lambert = (opts) => new THREE.MeshLambertMaterial(opts);

  // ------------------------------------------------------------------ track geometry in 3D
  // Loop-the-loop: the 2D road is straight for D units; in 3D the car goes up,
  // over (upside down) and down again, shifted sideways so the two ends pass.
  function loopShape(T, l) {
    const W = T.width, R = l.R, D = l.D, K = 1.9 * R, Q = (W + 30) / 1.56;
    const p0 = T.s[l.ls];
    const d = V(p0.tx, 0, p0.ty), n = V(-p0.ty, 0, p0.tx);
    const at = (w) => {
      const a = Math.PI * 2 * w;
      const g = D * w + K * Math.sin(a), h = R * (1 - Math.cos(a)), q = -Q * Math.sin(a);
      const p = V(p0.x, ROAD_Y, p0.y).addScaledVector(d, g).addScaledVector(n, q);
      p.y += h;
      const t = d.clone().multiplyScalar(D + 2 * Math.PI * K * Math.cos(a))
        .addScaledVector(UP, 2 * Math.PI * R * Math.sin(a))
        .addScaledVector(n, -2 * Math.PI * Q * Math.cos(a)).normalize();
      const u = new THREE.Vector3().crossVectors(n, t).normalize();
      const b = new THREE.Vector3().crossVectors(t, u).normalize();
      return { p, t, u, b };
    };
    // arc length table so the car moves smoothly
    const STEPS = 240, table = [0];
    let prev = at(0).p;
    for (let i = 1; i <= STEPS; i++) {
      const q = at(i / STEPS).p;
      table.push(table[i - 1] + q.distanceTo(prev));
      prev = q;
    }
    const Lc = table[STEPS];
    const wOfLen = (len) => {
      let lo = 0, hi = STEPS;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid] < len) lo = mid; else hi = mid; }
      const f = (len - table[lo]) / ((table[hi] - table[lo]) || 1);
      return (lo + f) / STEPS;
    };
    // 2D distance along the loop (0..D) -> distance along the 3D loop (0..Lc)
    const lenOf = (a2d) => {
      const x = RG.clamp(a2d, 0, D) / D;
      return RG.clamp(x * Lc + (D - Lc) / (2 * Math.PI) * Math.sin(2 * Math.PI * x), 0, Lc);
    };
    const frameAtLen = (len) => at(wOfLen(RG.clamp(len, 0, Lc)));
    const frame = (a2d) => frameAtLen(lenOf(a2d));
    return { frame, frameAtLen, lenOf, Lc, d, origin: p0, D };
  }

  function tunnelDepth(T, k) {
    for (const run of T.tunnelRuns) {
      if (k >= run.start && k <= run.end) {
        const e = Math.min(k - run.start, run.end - k) / 45;
        const f = RG.clamp(e, 0, 1);
        return -TUNNEL_DEPTH * f * f * (3 - 2 * f);
      }
    }
    return 0;
  }

  // Per-sample 3D frames for the main road (p: centre on the road surface).
  function buildFrames(T) {
    if (T._frames) return T._frames;
    const N = T.N, W = T.width;
    const frames = new Array(N);
    T._loopShapes = T.loops.map((l) => loopShape(T, l));
    for (let k = 0; k < N; k++) {
      const s = T.s[k];
      if (T.special[k] === 3) {
        const li = T.loops.findIndex((l) => ((k - l.ls + N) % N) <= l.n);
        const l = T.loops[li];
        frames[k] = T._loopShapes[li].frame(((k - l.ls + N) % N) * T.step);
        continue;
      }
      const t = V(s.tx, 0, s.ty), b0 = V(-s.ty, 0, s.tx);
      const phi = T.bankAt(k);
      const b = b0.clone().multiplyScalar(Math.cos(phi)).addScaledVector(UP, Math.sin(phi));
      const u = UP.clone().multiplyScalar(Math.cos(phi)).addScaledVector(b0, -Math.sin(phi));
      const p = V(s.x, ROAD_Y + tunnelDepth(T, k) + (W / 2 + 18) * Math.abs(Math.sin(phi)), s.y);
      frames[k] = { p, t, u, b };
    }
    T._frames = frames;
    return frames;
  }

  // Generic ribbon along a list of frames; columns are lateral offsets.
  function ribbon(frames, cols, opts) {
    opts = opts || {};
    const pos = [], uv = [], nrm = [], idx = [];
    let dist = 0;
    const nc = cols.length;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (i > 0) dist += f.p.distanceTo(frames[i - 1].p);
      for (let c = 0; c < nc; c++) {
        const lat = cols[c];
        const up = opts.lift ? opts.lift(f, lat) : 0;
        const p = f.p.clone().addScaledVector(f.b, lat).addScaledVector(f.u, up);
        pos.push(p.x, p.y, p.z);
        nrm.push(f.u.x, f.u.y, f.u.z);
        uv.push(c / (nc - 1), dist / (opts.vScale || 256));
      }
    }
    const rows = frames.length;
    for (let i = 0; i < rows - 1; i++) {
      if (opts.skip && opts.skip(i)) continue;
      for (let c = 0; c < nc - 1; c++) {
        const a = i * nc + c, b = a + 1, d = a + nc, e = d + 1;
        idx.push(a, b, d, b, e, d); // counter-clockwise seen from above: the lit side faces up
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  function flatFrames(samples, y) {
    return samples.map((s) => ({ p: V(s.x, y, s.y), t: V(s.tx, 0, s.ty), u: UP, b: V(-s.ty, 0, s.tx) }));
  }

  // ------------------------------------------------------------------ textures
  const texCache = {};
  function tex(key, make) { return texCache[key] || (texCache[key] = make()); }

  function roadTex(th) {
    return tex('road' + th.road + th.line, () => canvasTex(makeCanvas(128, 256, (g, w, h) => {
      g.fillStyle = th.road; g.fillRect(0, 0, w, h);
      const r = RG.rng(5);
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (r() * 0.06) + ')'; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.8; g.fillRect(w / 2 - 3, 0, 6, h * 0.3); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(2, 0, 4, h); g.fillRect(w - 6, 0, 4, h);
    }), true));
  }
  function curbTex(th) {
    return tex('curb' + th.curb, () => canvasTex(makeCanvas(16, 64, (g) => {
      g.fillStyle = th.roadEdge; g.fillRect(0, 0, 16, 32);
      g.fillStyle = th.curb; g.fillRect(0, 32, 16, 32);
    }), true));
  }
  // Shortcut surface: light sandy path with wheel tracks and a stone border,
  // clearly different from both the road and the grass.
  function dirtTex() {
    return tex('dirt', () => canvasTex(makeCanvas(128, 256, (g, w, h) => {
      g.fillStyle = '#f0c987'; g.fillRect(0, 0, w, h);
      const r = RG.rng(8);
      for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(170,120,60,0.3)' : 'rgba(255,250,230,0.45)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgba(160,105,50,0.45)'; g.fillRect(w * 0.26, 0, 12, h); g.fillRect(w * 0.66, 0, 12, h);
      for (let y = 0; y < h; y += 16) {
        g.fillStyle = y % 32 ? '#d9d4c8' : '#b9b2a4';
        g.fillRect(0, y, 9, 14); g.fillRect(w - 9, y, 9, 14);
      }
    }), true));
  }
  function signTex(text, color) {
    return tex('sign' + text, () => canvasTex(makeCanvas(256, 96, (g) => {
      RG.fillRR(g, 4, 4, 248, 88, 16, color || '#a8693a', '#6b3f1f', 6);
      g.fillStyle = '#fff'; g.font = 'bold 44px ' + RG.FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 128, 50);
    })));
  }
  function boostSignTex() {
    return tex('boostsign', () => canvasTex(makeCanvas(128, 128, (g) => {
      g.beginPath(); g.arc(64, 64, 58, 0, 6.3); g.fillStyle = '#ffb703'; g.fill();
      g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff';
      for (const y of [30, 62]) {
        g.beginPath(); g.moveTo(30, y + 30); g.lineTo(64, y); g.lineTo(98, y + 30); g.lineTo(84, y + 30); g.lineTo(64, y + 13); g.lineTo(44, y + 30); g.closePath(); g.fill();
      }
    })));
  }
  function faceTex(id, back) {
    return tex('face' + id + back, () => canvasTex(makeCanvas(128, 128, (g) => {
      g.translate(64, 74); RG.drawCharacter(g, id, 40, { back });
    })));
  }
  function nameTex(name) {
    return tex('name' + name, () => canvasTex(makeCanvas(256, 64, (g) => {
      g.font = 'bold 40px ' + RG.FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(name, 128, 34);
      g.fillStyle = '#fff'; g.fillText(name, 128, 34);
    })));
  }
  function lobsterTex(open) {
    return tex('lobster' + open, () => canvasTex(makeCanvas(128, 96, (g) => {
      g.translate(64, 56); g.scale(0.95, 0.95); RG.drawLobsterSide(g, open);
    })));
  }
  function fishTex(color) {
    return tex('fish' + color, () => canvasTex(makeCanvas(64, 32, (g) => {
      g.translate(34, 16); RG.drawFish(g, 1, color);
    })));
  }
  function blobTex() {
    return tex('blob', () => canvasTex(makeCanvas(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
      gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    })));
  }
  function boostTex() {
    return tex('boost', () => canvasTex(makeCanvas(128, 128, (g) => {
      g.fillStyle = '#ffb703'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#fff';
      for (let i = 0; i < 2; i++) {
        const y = 20 + i * 64;
        g.beginPath(); g.moveTo(24, y + 40); g.lineTo(64, y); g.lineTo(104, y + 40); g.lineTo(88, y + 40); g.lineTo(64, y + 18); g.lineTo(40, y + 40); g.closePath(); g.fill();
      }
    }), true));
  }
  function oilTex() {
    return tex('oil', () => canvasTex(makeCanvas(128, 128, (g) => {
      g.translate(64, 64);
      g.fillStyle = '#1f1f2b';
      g.beginPath(); g.ellipse(0, 0, 46, 34, 0.3, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(24, 14, 22, 16, 0, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(-26, -10, 20, 14, 0, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(160,120,255,0.4)'; g.beginPath(); g.ellipse(-6, -8, 16, 6, 0.5, 0, 6.3); g.fill();
    })));
  }
  function checkerTex() {
    return tex('checker', () => canvasTex(makeCanvas(32, 160, (g) => {
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(j * 16, i * 16, 16, 16); }
    })));
  }
  function decoTex(type, v) {
    return tex('deco' + type + v, () => canvasTex(RG.decoSprite(type, v).canvas));
  }

  // ------------------------------------------------------------------ decorations (low-poly, instanced)
  const G = {
    trunk: new THREE.CylinderGeometry(0.12, 0.16, 1, 6),
    ico: new THREE.IcosahedronGeometry(1, 0),
    cone: new THREE.ConeGeometry(1, 1, 7),
    sphere: new THREE.SphereGeometry(1, 8, 6),
    dodeca: new THREE.DodecahedronGeometry(1, 0),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
    box: new THREE.BoxGeometry(1, 1, 1),
    hemi: new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  // [geometry, colour, x, y, z, sx, sy, sz, rotZ] in units of the decoration radius
  const PARTS = {
    tree: [['trunk', '#7a4a24', 0, 0.45, 0, 1, 0.9, 1], ['ico', '#3fa748', 0, 1.35, 0, 0.95, 0.85, 0.95], ['ico', '#5cc45e', -0.2, 1.75, -0.15, 0.55, 0.5, 0.55]],
    pine: [['trunk', '#6b4a2a', 0, 0.3, 0, 1, 0.6, 1], ['cone', '#2c7a37', 0, 1.1, 0, 0.95, 1.5, 0.95], ['cone', '#3e9447', 0, 1.9, 0, 0.65, 1.1, 0.65]],
    snowpine: [['trunk', '#6b4a2a', 0, 0.3, 0, 1, 0.6, 1], ['cone', '#2a5e45', 0, 1.1, 0, 0.95, 1.5, 0.95], ['cone', '#f4f9ff', 0, 1.85, 0, 0.62, 1.0, 0.62]],
    bush: [['ico', '#3c9a43', 0, 0.45, 0, 0.9, 0.65, 0.9], ['ico', '#4cb153', 0.3, 0.7, 0.2, 0.55, 0.5, 0.55]],
    hedge: [['ico', '#2f8f3a', 0, 0.35, 0, 0.9, 0.55, 0.9], ['ico', '#43a84b', 0.35, 0.55, -0.2, 0.55, 0.4, 0.55], ['ico', '#3c9a43', -0.3, 0.5, 0.3, 0.5, 0.38, 0.5]],
    flowerbush: [['ico', '#2f8f3a', 0, 0.5, 0, 0.9, 0.7, 0.9], ['sphere', '#ff6b8b', 0.3, 0.95, 0.2, 0.14, 0.14, 0.14], ['sphere', '#ffd23f', -0.35, 0.85, -0.1, 0.13, 0.13, 0.13], ['sphere', '#ffffff', 0.05, 1.05, -0.35, 0.13, 0.13, 0.13], ['sphere', '#ff6b8b', -0.1, 0.95, 0.4, 0.12, 0.12, 0.12]],
    rock: [['dodeca', '#8b8f98', 0, 0.3, 0, 0.8, 0.55, 0.7]],
    mushroom: [['cyl', '#f4ead8', 0, 0.35, 0, 0.25, 0.7, 0.25], ['hemi', '#e2392f', 0, 0.65, 0, 0.9, 0.7, 0.9]],
    cactus: [['cyl', '#4fb05a', 0, 0.85, 0, 0.3, 1.7, 0.3], ['cyl', '#4fb05a', 0.5, 1.0, 0, 0.18, 0.8, 0.18], ['cyl', '#4fb05a', -0.5, 1.2, 0, 0.18, 0.7, 0.18], ['sphere', '#ff7fae', 0, 1.75, 0, 0.16, 0.16, 0.16]],
    snowman: [['sphere', '#ffffff', 0, 0.7, 0, 0.8, 0.75, 0.8], ['sphere', '#ffffff', 0, 1.65, 0, 0.55, 0.55, 0.55], ['cone', '#ff8a1f', 0.6, 1.7, 0, 0.08, 0.4, 0.08, -Math.PI / 2], ['sphere', '#222222', 0.45, 1.85, 0.18, 0.06, 0.06, 0.06], ['sphere', '#222222', 0.45, 1.85, -0.18, 0.06, 0.06, 0.06]],
    palm: [['trunk', '#8a5a2b', 0, 1.1, 0, 0.9, 2.2, 0.9], ['cone', '#3fa748', 0, 2.25, 0, 1.2, 0.4, 1.2, Math.PI], ['sphere', '#6b4220', 0.12, 2.1, 0.1, 0.1, 0.1, 0.1], ['sphere', '#6b4220', -0.1, 2.1, -0.08, 0.1, 0.1, 0.1]],
    umbrella: [['cyl', '#dddddd', 0, 0.95, 0, 0.04, 1.9, 0.04], ['cone', '#e8423f', 0, 1.95, 0, 1.0, 0.45, 1.0]],
    lavarock: [['dodeca', '#2a1d1b', 0, 0.35, 0, 0.85, 0.65, 0.8], ['ico', '#ff7a1f', 0.2, 0.55, 0.1, 0.35, 0.35, 0.35]],
  };
  const FLAT = { flower: 1, pond: 1, lavapool: 1 };

  function buildDecorations(group, list) {
    const byType = {};
    for (const d of list) (byType[d.type] = byType[d.type] || []).push(d);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = V(0, 0, 0), sc = V(1, 1, 1);
    const col = new THREE.Color();
    for (const type in byType) {
      const items = byType[type];
      if (FLAT[type]) {
        for (let v = 0; v < 4; v++) {
          const its = items.filter((d) => d.v === v);
          if (!its.length) continue;
          const sp = RG.decoSprite(type, v);
          const geo = new THREE.PlaneGeometry(sp.world, sp.world).rotateX(-Math.PI / 2);
          const mat = lambert({ map: decoTex(type, v), transparent: true, alphaTest: 0.3, depthWrite: false });
          const im = new THREE.InstancedMesh(geo, mat, its.length);
          its.forEach((d, i) => { m4.makeTranslation(d.x, 0.3 + (type === 'flower' ? 0.2 : 0), d.y); im.setMatrixAt(i, m4); });
          group.add(im);
        }
        continue;
      }
      const parts = PARTS[type];
      if (!parts) continue;
      // blob shadows
      const sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), items.length);
      items.forEach((d, i) => { const r = d.r * 2.4; m4.makeScale(r, 1, r).setPosition(d.x + d.r * 0.15, 0.25, d.y + d.r * 0.15); sh.setMatrixAt(i, m4); });
      group.add(sh);
      for (const pt of parts) {
        const [gname, color, px, py, pz, sx, sy, sz, rz] = pt;
        const mat = lambert({ color: 0xffffff, flatShading: true });
        const im = new THREE.InstancedMesh(G[gname], mat, items.length);
        items.forEach((d, i) => {
          const r = d.r * (0.85 + 0.1 * d.v);
          const yaw = ((d.x * 13.7 + d.y * 7.1) % 6.28);
          e.set(0, yaw, rz || 0); q.setFromEuler(e);
          const off = V(px * r, py * r, pz * r).applyAxisAngle(UP, yaw);
          pos.set(d.x + off.x, off.y, d.y + off.z);
          sc.set(sx * r, sy * r, sz * r);
          m4.compose(pos, q, sc);
          im.setMatrixAt(i, m4);
          col.set(type === 'umbrella' && gname === 'cone' ? ['#e8423f', '#2b7de9', '#3bb34a', '#f39c12'][(i * 7) % 4] : color);
          if (gname === 'ico' || gname === 'cone') col.offsetHSL(0, 0, ((i * 37) % 10 - 5) / 120);
          im.setColorAt(i, col);
        });
        group.add(im);
      }
    }
  }

  // ------------------------------------------------------------------ cars
  function box(w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(G.box, lambert({ color, flatShading: true }));
    m.scale.set(w, h, d); m.position.set(x, y, z);
    return m;
  }
  function wheel(r, wdt, x, z) {
    const m = new THREE.Mesh(G.cyl, lambert({ color: '#24242c' }));
    m.scale.set(r, wdt, r); m.rotation.x = Math.PI / 2; m.position.set(x, r, z);
    return m;
  }
  // Car model: local +X forward, +Y up.
  function buildCarModel(vid, color, charId) {
    const g = new THREE.Group();
    const dark = new THREE.Color(color).offsetHSL(0, 0, -0.18).getStyle();
    const light = new THREE.Color(color).offsetHSL(0, 0, 0.15).getStyle();
    let headX = -6, headY = 30, headS = 32;
    if (vid === 'racer') {
      g.add(box(70, 10, 22, color, 0, 9, 0), box(8, 4, 40, dark, 34, 6, 0), box(8, 3, 36, dark, -34, 22, 0), box(4, 12, 4, dark, -34, 15, 12), box(4, 12, 4, dark, -34, 15, -12));
      g.add(box(40, 3, 6, '#ffffff', 6, 14.5, 0));
      g.add(wheel(9, 10, 22, 17), wheel(9, 10, 22, -17), wheel(10, 11, -22, 18), wheel(10, 11, -22, -18));
      headX = -8; headY = 28;
    } else if (vid === 'truck') {
      g.add(box(60, 18, 34, color, 0, 30, 0), box(16, 12, 28, light, 18, 44, 0), box(10, 4, 36, '#ffd23f', -8, 39.5, 0));
      g.add(wheel(17, 15, 21, 24), wheel(17, 15, 21, -24), wheel(17, 15, -21, 24), wheel(17, 15, -21, -24));
      headX = -6; headY = 58; headS = 34;
    } else if (vid === 'scooter') {
      g.add(box(36, 10, 16, color, -2, 14, 0), box(16, 6, 12, light, -6, 21, 0), box(4, 26, 4, '#33343d', 15, 22, 0), box(4, 4, 30, '#33343d', 15, 34, 0));
      g.add(wheel(9, 7, 19, 0), wheel(9, 7, -19, 0));
      headX = -5; headY = 38; headS = 32;
    } else {
      g.add(box(54, 10, 28, color, 0, 9, 0), box(16, 6, 22, light, 18, 14, 0), box(6, 6, 34, dark, 28, 8, 0), box(8, 8, 22, '#555a63', -29, 10, 0));
      g.add(wheel(8, 9, 18, 19), wheel(8, 9, 18, -19), wheel(9, 10, -18, 20), wheel(9, 10, -18, -20));
    }
    const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceTex(charId, false) }));
    head.scale.set(headS * 1.25, headS * 1.25, 1);
    head.position.set(headX, headY, 0);
    g.add(head);
    g.userData.head = head;
    return g;
  }

  // ------------------------------------------------------------------ renderer
  class Renderer3D {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.camera = new THREE.PerspectiveCamera(62, 1, 5, 7000);
      this.scene = new THREE.Scene();
      this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.75));
      const sun = new THREE.DirectionalLight(0xffffff, 0.7);
      sun.position.set(-0.5, 1, -0.3);
      this.scene.add(sun);
      this.trackGroup = null; this.trackIndex = -1;
      this.dyn = null; this.race = null;
      this.cam = null;
    }

    resize(w, h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }

    dispose(obj) {
      obj.traverse((o) => {
        if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
    }

    setRace(race) {
      if (race === this.race) return;
      this.race = race;
      if (race.ti !== this.trackIndex) {
        if (this.trackGroup) { this.scene.remove(this.trackGroup); this.dispose(this.trackGroup); }
        this.trackGroup = this.buildTrack(race.T);
        this.scene.add(this.trackGroup);
        this.trackIndex = race.ti;
      }
      if (this.dyn) { this.scene.remove(this.dyn.group); this.dispose(this.dyn.group); }
      this.dyn = this.buildDynamic(race);
      this.scene.add(this.dyn.group);
      const th = race.T.theme;
      this.scene.background = new THREE.Color(th.sky || '#8fd3ff');
      this.scene.fog = new THREE.Fog(th.sky || '#8fd3ff', 1600, 4200);
      this.cam = null;
    }

    buildTrack(T) {
      const group = new THREE.Group();
      const th = T.theme, W = T.width, N = T.N;
      const F = buildFrames(T);

      // ground with holes for the sea and the water channels
      const b = T.bounds;
      let minX = b.minX - 3200, minY = b.minY - 3200, maxX = b.maxX + 3200, maxY = b.maxY + 3200;
      for (const w of T.sea) { minX = Math.min(minX, w.bbox.minX - 300); minY = Math.min(minY, w.bbox.minY - 300); maxX = Math.max(maxX, w.bbox.maxX + 300); maxY = Math.max(maxY, w.bbox.maxY + 300); }
      const shape = new THREE.Shape([new THREE.Vector2(minX, minY), new THREE.Vector2(maxX, minY), new THREE.Vector2(maxX, maxY), new THREE.Vector2(minX, maxY)]);
      for (const w of T.sea) shape.holes.push(new THREE.Path(w.pts.filter((_, i) => i % 3 === 0).map((p) => new THREE.Vector2(p.x, p.y))));
      for (const j of T.jumps) shape.holes.push(new THREE.Path(j.pts.map((p) => new THREE.Vector2(p.x, p.y))));
      const groundGeo = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
      const uvs = groundGeo.attributes.uv;
      for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 300, uvs.getY(i) / 300);
      const gtex = canvasTex(RG.makeGroundCanvas(th, 11 + T.index), true);
      group.add(new THREE.Mesh(groundGeo, lambert({ map: gtex, side: THREE.DoubleSide })));

      // water: sea and jump channels (surface, floor, side walls)
      const waterTex = canvasTex(RG.makeWaterCanvas(), true);
      waterTex.repeat.set(1 / 220, 1 / 220);
      const waterMat = new THREE.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
      const addWater = (pts, floorY, wallColor) => {
        const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
        const surf = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2);
        surf.translate(0, -2, 0);
        const m = new THREE.Mesh(surf, waterMat); m.renderOrder = 2; group.add(m);
        const floor = new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2); floor.translate(0, floorY, 0);
        group.add(new THREE.Mesh(floor, lambert({ color: '#2a6f9e', side: THREE.DoubleSide })));
        const fr = pts.concat([pts[0]]).map((p) => ({ p: V(p.x, 0, p.y), b: UP, u: V(0, 0, 1), t: V(1, 0, 0) }));
        group.add(new THREE.Mesh(ribbon(fr, [floorY, 0]), lambert({ color: wallColor, side: THREE.DoubleSide })));
      };
      for (const w of T.sea) addWater(w.pts.filter((_, i) => i % 3 === 0), SEA_FLOOR, '#d9c08a');
      for (const j of T.jumps) addWater(j.pts, -60, '#9a7a50');
      // white surf along the beach
      for (const w of T.sea) {
        const pts = w.pts.filter((_, i) => i % 3 === 0);
        const fr = pts.concat([pts[0]]).map((p, i, a) => {
          const q = a[(i + 1) % a.length], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
          return { p: V(p.x, 0.6, p.y), u: UP, t: V(dx / l, 0, dy / l), b: V(-dy / l, 0, dx / l) };
        });
        group.add(new THREE.Mesh(ribbon(fr, [-22, 22]), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })));
      }

      // shortcuts (dirt), drawn just under the main road
      const curbGap = { '-1': new Set(), '1': new Set() };
      for (const sc of T.shortcuts) {
        const fr = flatFrames(sc.s, 0.7);
        group.add(new THREE.Mesh(ribbon(fr, [-sc.width / 2 - 10, sc.width / 2 + 10], { vScale: 256 }), lambert({ map: dirtTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })));
        // open the curb where the sandy path leaves / joins the road
        for (const [end, from, to] of [[sc.a, -6, 45], [sc.b, -45, 6]]) {
          for (let d = from; d <= to; d++) {
            const k = (end + d + N) % N, m = T.s[k];
            for (const side of [-1, 1]) {
              const cx = m.x - m.ty * side * (W / 2 + 8), cy = m.y + m.tx * side * (W / 2 + 8);
              for (let i = 0; i < sc.N; i += 2) {
                if ((sc.s[i].x - cx) ** 2 + (sc.s[i].y - cy) ** 2 < (sc.width / 2 + 6) ** 2) { curbGap[side].add(k); break; }
              }
            }
          }
        }
        // a wooden "SNARVEI" sign by the entrance
        const q = sc.s[Math.min(sc.N - 1, (sc.k0 || 0) + 2)];
        const side = ((q.x - T.s[sc.a].x) * -T.s[sc.a].ty + (q.y - T.s[sc.a].y) * T.s[sc.a].tx) >= 0 ? 1 : -1;
        const m = T.s[(sc.a + 4) % N];
        const off = side * (W / 2 + 34);
        const sx = m.x - m.ty * off, sy = m.y + m.tx * off;
        const postM = new THREE.Mesh(G.box, lambert({ color: '#6b3f1f' }));
        postM.scale.set(8, 90, 8); postM.position.set(sx, 45, sy); group.add(postM);
        const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex('SNARVEI') }));
        board.scale.set(110, 41, 1); board.position.set(sx, 100, sy); group.add(board);
      }

      // main road + curbs (no road over the jump water)
      const closed = F.concat([F[0]]);
      const skip = (i) => T.gap[i % N] && T.gap[(i + 1) % N];
      const roadMat = lambert({ map: roadTex(th), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
      group.add(new THREE.Mesh(ribbon(closed, [-W / 2, -W / 4, 0, W / 4, W / 2], { skip }), roadMat));
      const curbMat = lambert({ map: curbTex(th), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
      group.add(new THREE.Mesh(ribbon(closed, [W / 2, W / 2 + 16], { skip: (i) => skip(i) || curbGap['1'].has(i % N), vScale: 68 }), curbMat));
      group.add(new THREE.Mesh(ribbon(closed, [-W / 2 - 16, -W / 2], { skip: (i) => skip(i) || curbGap['-1'].has(i % N), vScale: 68 }), curbMat));

      // walls along tunnels, loops and wall-rides
      const special = [];
      let k = 0;
      while (k < N) {
        if (!T.special[k]) { k++; continue; }
        const st = k; while (k < N && T.special[k]) k++;
        special.push([Math.max(0, st - 1), Math.min(N - 1, k)]);
      }
      const wallMat = lambert({ color: '#e9eef5', side: THREE.DoubleSide });
      for (const [a, z] of special) {
        const fr = F.slice(a, z + 1);
        for (const edge of [-W / 2 - 17, W / 2 + 17]) {
          const wf = fr.map((f) => ({ p: f.p.clone().addScaledVector(f.b, edge), b: f.u, u: f.b, t: f.t }));
          group.add(new THREE.Mesh(ribbon(wf, [0, 24]), wallMat));
        }
        // supports under raised parts (loops / wall-rides)
        for (let i = 0; i < fr.length; i += 10) {
          const f = fr[i];
          const base = f.p.clone().addScaledVector(f.b, 0);
          if (base.y < 30 || f.u.y < 0.7 || T.special[(a + i) % N] !== 3) continue;
          const pillar = new THREE.Mesh(G.cyl, lambert({ color: '#b9c3cf' }));
          pillar.scale.set(5, base.y, 5); pillar.position.set(base.x, base.y / 2, base.z);
          group.add(pillar);
        }
      }

      // glass tunnels under the sea
      for (const run of T.tunnelRuns) {
        const fr = F.slice(run.start, run.end + 1);
        const Rt = W / 2 + 26;
        const pos = [], idx = [];
        const segs = 12;
        fr.forEach((f) => {
          for (let i = 0; i <= segs; i++) {
            const a = Math.PI * i / segs;
            const p = f.p.clone().addScaledVector(f.b, Math.cos(a) * Rt).addScaledVector(f.u, Math.sin(a) * Rt * 0.85);
            pos.push(p.x, p.y, p.z);
          }
        });
        for (let r = 0; r < fr.length - 1; r++) for (let i = 0; i < segs; i++) {
          const a = r * (segs + 1) + i; idx.push(a, a + segs + 1, a + 1, a + 1, a + segs + 1, a + segs + 2);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const glass = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
        glass.renderOrder = 3; group.add(glass);
        // ribs and entrance arches
        for (let i = 0; i < fr.length; i += 20) {
          const f = fr[i];
          const end = i === 0 || i + 20 >= fr.length;
          for (let j = 0; j <= segs; j++) {
            const a = Math.PI * j / segs;
            const p = f.p.clone().addScaledVector(f.b, Math.cos(a) * Rt).addScaledVector(f.u, Math.sin(a) * Rt * 0.85);
            const m = new THREE.Mesh(G.sphere, lambert({ color: end ? '#7d8b99' : '#ffffff' }));
            m.scale.setScalar(end ? 10 : 2.5); m.position.copy(p);
            group.add(m);
          }
        }
      }

      // ramps in front of the water channels
      for (const j of T.jumps) {
        const n = (j.gs - j.rampStart + N) % N;
        const fr = [];
        for (let i = 0; i <= n; i++) fr.push(F[(j.rampStart + i) % N]);
        const lift = (f, lat) => RAMP_H * (fr.indexOf(f) / n);
        const g = ribbon(fr, [-W / 2 + 4, W / 2 - 4], { lift, vScale: 40 });
        const wood = canvasTex(makeCanvas(64, 64, (c) => { c.fillStyle = '#d39a5a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#9a5f33'; c.fillRect(0, 0, 64, 5); }), true);
        group.add(new THREE.Mesh(g, lambert({ map: wood, side: THREE.DoubleSide })));
        const f = F[j.gs];
        const front = new THREE.Mesh(G.box, lambert({ map: canvasTex(makeCanvas(128, 16, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#222' : '#ffd23f'; c.fillRect(i * 16, 0, 16, 16); } })) }));
        front.matrixAutoUpdate = false;
        front.matrix.makeBasis(f.t, f.u, new THREE.Vector3().crossVectors(f.t, f.u)).scale(V(5, RAMP_H, W - 8)).setPosition(f.p.clone().addScaledVector(f.u, RAMP_H / 2));
        group.add(front);
      }

      // start/finish line, boost pads, oil: painted on the road, always drawn on top of it
      const onRoad = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 };
      const flatPlane = (x, y, a, w, l, mat, h) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(l, w).rotateX(-Math.PI / 2), mat);
        m.position.set(x, h || ROAD_Y + 1.2, y); m.rotation.y = -a;
        m.renderOrder = 1;
        group.add(m); return m;
      };
      const s0 = T.s[0], a0 = Math.atan2(s0.ty, s0.tx);
      flatPlane(s0.x, s0.y, a0, W + 30, 48, lambert(Object.assign({ map: checkerTex() }, onRoad)));
      // big checkered arch over the finish line, easy to see from far away
      const arch = new THREE.Group();
      const post = lambert({ color: '#f4f4f4' });
      for (const sd of [-1, 1]) {
        const pm = new THREE.Mesh(G.box, post);
        pm.scale.set(16, 190, 16); pm.position.set(0, 95, sd * (W / 2 + 36));
        arch.add(pm);
      }
      const banner = new THREE.Mesh(G.box, lambert({ map: canvasTex(makeCanvas(512, 96, (g) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 96);
        for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 16, j * 16, 16, 16); g.fillRect(i * 16, 64 + j * 16, 16, 16); }
        g.fillStyle = '#e8423f'; g.fillRect(0, 32, 512, 32);
        g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('MÅL', 256, 49);
      })) }));
      banner.scale.set(10, 48, W + 88); banner.position.set(0, 186, 0);
      arch.add(banner);
      arch.position.set(s0.x, ROAD_Y, s0.y); arch.rotation.y = -a0;
      group.add(arch);
      this.boostTex = boostTex();
      this.boostSigns = [];
      for (const bo of T.boosts) {
        const f0 = F[bo.i];
        const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: boostSignTex() }));
        sign.scale.set(78, 78, 1);
        sign.userData.base = V(bo.x, f0.p.y, bo.y).addScaledVector(f0.u, 85);
        sign.position.copy(sign.userData.base);
        group.add(sign);
        this.boostSigns.push(sign);
        const f = F[bo.i];
        const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 100).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(Object.assign({ map: this.boostTex }, onRoad)));
        m.matrixAutoUpdate = false;
        m.renderOrder = 1;
        const p = V(bo.x, f.p.y + 1.2, bo.y);
        m.matrix.makeBasis(f.b.clone().negate(), f.u, f.t.clone().negate()).setPosition(p.addScaledVector(f.u, 0.4));
        group.add(m);
      }
      for (const o of T.oil) flatPlane(o.x, o.y, o.seed, 80, 80, lambert(Object.assign({ map: oilTex(), transparent: true, alphaTest: 0.2 }, onRoad)));

      // decorations, hedges and the finish-line bushes
      buildDecorations(group, T.decos.concat(T.hedges.map((h) => ({ type: 'hedge', x: h.x, y: h.y, r: h.r, v: 1 }))));
      return group;
    }

    buildDynamic(race) {
      const group = new THREE.Group();
      const cars = race.cars.map((car) => {
        const model = buildCarModel(car.veh.id, car.color, car.ch.id);
        model.matrixAutoUpdate = false;
        group.add(model);
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
        shadow.matrixAutoUpdate = false;
        group.add(shadow);
        let tag = null;
        if (!car.isPlayer && !race.demo) {
          tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex(car.name), depthTest: false, transparent: true }));
          tag.scale.set(90, 22, 1); tag.renderOrder = 10;
          group.add(tag);
        }
        return { car, model, shadow, tag };
      });
      const lobsters = race.lobsters.map(() => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lobsterTex(false), transparent: true, alphaTest: 0.2 }));
        sp.scale.set(70, 52, 1);
        group.add(sp);
        return sp;
      });
      const fish = race.T.fish.map((f) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fishTex(f.c), transparent: true, alphaTest: 0.2 }));
        sp.scale.set(40 * f.size, 20 * f.size, 1);
        group.add(sp);
        return sp;
      });
      const MAXP = 300;
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MAXP * 3), 3));
      pg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(MAXP * 3), 3));
      const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 11, vertexColors: true, sizeAttenuation: true }));
      points.frustumCulled = false;
      group.add(points);
      return { group, cars, lobsters, fish, points, MAXP };
    }

    // 3D frame of a car (position on the road surface, forward, up, side).
    carFrame(car) {
      const T = this.race.T, N = T.N, F = buildFrames(T);
      const k = car.idx, s = T.s[k];
      let base;
      if (T.special[k] === 3) {
        const li = T.loops.findIndex((l) => ((k - l.ls + N) % N) <= l.n);
        const L = T._loopShapes[li];
        const a2d = (car.x - L.origin.x) * L.d.x + (car.y - L.origin.y) * L.d.z;
        base = L.frame(a2d);
        base = { p: base.p.clone().addScaledVector(base.b, car.latDist), t: base.t, u: base.u, b: base.b };
      } else if (T.special[k]) {
        const f0 = F[k], f1 = F[(k + 1) % N];
        const fr = RG.clamp(((car.x - s.x) * s.tx + (car.y - s.y) * s.ty) / T.step, -1, 1);
        const p = f0.p.clone().lerp(f1.p, Math.max(0, fr)).addScaledVector(f0.b, car.latDist);
        base = { p, t: f0.t, u: f0.u, b: f0.b };
      } else {
        let h = ROAD_Y;
        for (const j of T.jumps) {
          const n = (j.gs - j.rampStart + N) % N, d = (k - j.rampStart + N) % N;
          if (d <= n && Math.abs(car.latDist) < T.width / 2) h += RAMP_H * d / n;
        }
        base = { p: V(car.x, h, car.y), t: V(s.tx, 0, s.ty), u: UP, b: V(-s.ty, 0, s.tx) };
      }
      const rel = car.angle - Math.atan2(s.ty, s.tx);
      const fwd = base.t.clone().multiplyScalar(Math.cos(rel)).addScaledVector(base.b, Math.sin(rel)).normalize();
      return { p: base.p, fwd, up: base.u };
    }

    // A point on the road `back` units behind the car (2D distance), used to
    // keep the camera on the track in loops and wall-rides.
    railFrame(car, back) {
      const T = this.race.T, N = T.N, F = buildFrames(T);
      const lat = RG.clamp(car.latDist, -T.width / 2, T.width / 2);
      const k = car.idx;
      // In and just after a loop, measure `back` along the 3D loop itself, so
      // the camera stays a steady distance behind the car all the way round.
      const atLen = (li, len) => {
        const f = T._loopShapes[li].frameAtLen(len);
        return { p: f.p.clone().addScaledVector(f.b, lat), u: f.u, t: f.t };
      };
      const before = (li, dist) => {
        const f = F[(T.loops[li].ls - Math.round(dist / T.step) + N) % N];
        return { p: f.p.clone().addScaledVector(f.b, lat), u: f.u, t: f.t };
      };
      for (let li = 0; li < T.loops.length; li++) {
        const l = T.loops[li], L = T._loopShapes[li];
        const into = (k - l.ls + N) % N;
        let carLen = null;
        if (into <= l.n) carLen = L.lenOf((car.x - L.origin.x) * L.d.x + (car.y - L.origin.y) * L.d.z);
        else if (into - l.n < back / T.step) carLen = L.Lc + (into - l.n) * T.step;
        if (carLen == null) continue;
        const camLen = carLen - back;
        if (camLen >= 0) return atLen(li, Math.min(camLen, L.Lc));
        return before(li, -camLen);
      }
      const kb = (k - Math.round(back / T.step) + N) % N;
      const f = F[kb];
      return { p: f.p.clone().addScaledVector(f.b, lat), u: f.u, t: f.t };
    }

    render(race, dt, mode, w, h) {
      this.setRace(race);
      const d = this.dyn, cam = this.camera;
      const tmpSide = new THREE.Vector3();

      // cars
      let playerFrame = null;
      for (const c of d.cars) {
        const car = c.car;
        const f = this.carFrame(car);
        let pos = f.p.clone();
        const ground = f.p.clone();
        if (car.air > 0) {
          const prog = RG.clamp(1 - car.air / car.airMax, 0, 1);
          pos.y += RAMP_H * (1 - prog) + Math.sin(Math.PI * prog) * 95;
        }
        let scale = 1;
        if (car.splash > 0) { const kk = car.splash / 1.1; scale = 0.4 + 0.6 * kk; pos.y -= (1 - kk) * 40; }
        tmpSide.crossVectors(f.fwd, f.up);
        c.model.matrix.makeBasis(f.fwd, f.up, tmpSide).scale(V(scale, scale, scale)).setPosition(pos);
        c.model.visible = !(car.splash > 0 && car.splash < 0.3);
        c.shadow.matrix.makeBasis(f.fwd, f.up, tmpSide).scale(V(car.dims.L + 16, 1, car.dims.W + 14)).setPosition(ground.addScaledVector(f.up, 0.8));
        c.shadow.visible = !(car.splash > 0);
        // face when seen from the front, back of the head when seen from behind
        const head = c.model.userData.head;
        const toCam = cam.position.clone().sub(pos);
        const back = toCam.dot(f.fwd) < 0;
        const want = faceTex(car.ch.id, back);
        if (head.material.map !== want) { head.material.map = want; head.material.needsUpdate = true; }
        if (c.tag) {
          c.tag.position.copy(pos).addScaledVector(f.up, 78);
          const dCam = toCam.length();
          c.tag.visible = dCam > 260 && dCam < 1100;
        }
        if (car === race.player) playerFrame = { pos, fwd: f.fwd, up: f.up };
      }

      // lobsters
      const t = performance.now() / 1000;
      const camRight = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      race.lobsters.forEach((L, i) => {
        const sp = d.lobsters[i];
        const hop = L.state === 'run' ? Math.abs(Math.sin(t * 18 + i)) * 6 : 0;
        const peek = L.state === 'home' && !L.beach ? 22 : 28;
        sp.position.set(L.x, peek + hop, L.y);
        const open = Math.sin(L.claw) > 0;
        const want = lobsterTex(open);
        if (sp.material.map !== want) { sp.material.map = want; sp.material.needsUpdate = true; }
        const dir = Math.cos(L.a) * camRight.x + Math.sin(L.a) * camRight.z;
        sp.scale.x = (dir >= 0 ? 1 : -1) * 70;
      });
      // fish swim around the tunnel
      race.T.fish.forEach((f, i) => {
        const a = f.ph + t * f.sp;
        d.fish[i].position.set(f.x + Math.cos(a) * f.r, -70 - (i % 5) * 30, f.y + Math.sin(a) * f.r);
      });
      if (this.boostTex) this.boostTex.offset.y = (t * 1.6) % 1;
      (this.boostSigns || []).forEach((sg, i) => { sg.position.copy(sg.userData.base); sg.position.y += Math.sin(t * 3 + i) * 8; });

      // particles
      const pa = d.points.geometry.attributes.position, ca = d.points.geometry.attributes.color;
      const col = new THREE.Color();
      let n = 0;
      for (const q of race.particles) {
        if (n >= d.MAXP) break;
        const life = q.life / q.max;
        const y = q.confetti ? 20 + 60 * life : 8 + (1 - life) * 14;
        pa.setXYZ(n, q.x, y, q.y);
        col.set(q.color); ca.setXYZ(n, col.r, col.g, col.b);
        n++;
      }
      for (let i = n; i < d.MAXP; i++) pa.setXYZ(i, 0, -9999, 0);
      pa.needsUpdate = true; ca.needsUpdate = true;
      d.points.geometry.setDrawRange(0, n);

      // camera
      if (playerFrame) this.updateCamera(dt, playerFrame, race, mode);
      this.renderer.render(this.scene, cam);
    }

    updateCamera(dt, pf, race, mode) {
      const cam = this.camera;
      const p = race.player;
      // during an oil spin the camera keeps looking along the road
      let fwd = pf.fwd;
      if (p.spin > 0 && this.cam) fwd = this.cam.fwd;
      if (!this.cam) this.cam = { fwd: fwd.clone(), up: pf.up.clone(), pos: null };
      const c = this.cam;
      const k = 1 - Math.exp(-dt * 5);
      c.fwd.lerp(fwd, k).normalize();
      c.up.lerp(pf.up, 1 - Math.exp(-dt * 6)).normalize();
      let target, look;
      if (mode === 'above') {
        // straight down onto the car, the ground always level
        const flat = V(c.fwd.x, 0, c.fwd.z);
        if (flat.lengthSq() < 1e-4) flat.set(1, 0, 0);
        flat.normalize();
        target = pf.pos.clone().add(V(0, 760, 0)).addScaledVector(flat, -170);
        look = pf.pos.clone().addScaledVector(flat, 110);
        cam.up.copy(flat);
      } else {
        target = pf.pos.clone().addScaledVector(c.fwd, -205).addScaledVector(c.up, 92);
        look = pf.pos.clone().addScaledVector(c.fwd, 150).addScaledVector(c.up, 22);
        // in loops and wall-rides, follow the road itself so the camera stays on the track
        const T = race.T, N = T.N;
        let near = false;
        for (let d = -40; d <= 40 && !near; d += 4) if (T.special[(p.idx + d + N) % N] >= 2) near = true;
        c.rail = (c.rail || 0) + ((near ? 1 : 0) - (c.rail || 0)) * Math.min(1, dt * 3);
        if (c.rail > 0.01) {
          const rf = this.railFrame(p, 200);
          const rTarget = rf.p.clone().addScaledVector(rf.u, 70);
          const rLook = pf.pos.clone().addScaledVector(pf.up, 25).addScaledVector(pf.fwd, 60);
          target.lerp(rTarget, c.rail); look.lerp(rLook, c.rail);
          c.up.lerp(rf.u, c.rail * (1 - Math.exp(-dt * 14))).normalize();
          c.railSnap = c.rail > 0.5;
        }
        cam.up.copy(c.up);
      }
      if (!c.pos) c.pos = target.clone();
      // on the rail (loops, wall-rides) follow tightly so the view doesn't swing
      c.pos.lerp(target, 1 - Math.exp(-dt * (c.railSnap ? 20 : 9)));
      cam.position.copy(c.pos);
      const sp = RG.clamp(Math.abs(p.speed) / p.stats.maxSpeed, 0, 1.4);
      const fov = (mode === 'above' ? 55 : 60) + sp * 10;
      if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
      cam.lookAt(look);
    }
  }

  RG.Renderer3D = Renderer3D;
})(window.RG);
