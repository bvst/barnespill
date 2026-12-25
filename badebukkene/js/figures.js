'use strict';
/* Badebukkene – figurene i 3D: de tre bukkene, trollet og badeanda. Alt er laget i kode.
   Figurene ser mot +z, og føttene står i y = 0. */
(function () {
const T = window.THREE;
if (T.ColorManagement) { T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true; }
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const mat = (color, rough, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: rough == null ? 0.6 : rough }, extra));
const plastic = (color) => new T.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
// Små kuler trenger færre trekanter
const SPH = [new T.SphereGeometry(1, 34, 24), new T.SphereGeometry(1, 20, 14), new T.SphereGeometry(1, 12, 9)];
function ball(m, x, y, z, sx, sy, sz, parent) {
  const R = Math.max(sx, sy || 0, sz || 0), o = new T.Mesh(SPH[R > 0.24 ? 0 : R > 0.09 ? 1 : 2], m);
  o.position.set(x, y, z); o.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o); return o;
}
// Rør som blir smalere: horn, armer, bein, ører, smil.
function tube(pts, r0, r1, m, parent, seg) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => V3(...p))), n = seg || 24, rs = 12;
  const g = new T.TubeGeometry(curve, n, 1, rs, false), pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i <= n; i++) {
    const c = curve.getPointAt(i / n), r = r0 + (r1 - r0) * i / n;
    for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; pos.setXYZ(k, c.x + nor.getX(k) * r, c.y + nor.getY(k) * r, c.z + nor.getZ(k) * r); }
  }
  const o = new T.Mesh(g, m); o.castShadow = true; parent.add(o);
  for (const [k, r] of [[0, r0], [1, r1]]) { const p = curve.getPointAt(k); ball(m, p.x, p.y, p.z, r, r, r, o); }
  return o;
}

// ---------- Pels: mange tynne skall utenpå hverandre, der hvert skall har færre hår enn det innenfor ----------
const SHELLS = 10;
function fur(o, color, tip, len, density, floor) {
  const g = o.geometry.clone();
  const h = new Float32Array(SHELLS); for (let i = 0; i < SHELLS; i++) h[i] = (i + 1) / SHELLS;
  g.setAttribute('aH', new T.InstancedBufferAttribute(h, 1));
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const sc = o.scale;
  m.onBeforeCompile = (s) => {
    s.uniforms.uA = { value: new T.Color(color) }; s.uniforms.uB = { value: new T.Color(tip) };
    s.uniforms.uLen = { value: len }; s.uniforms.uSc = { value: sc.clone() }; s.uniforms.uDen = { value: density || 46 }; s.uniforms.uFloor = { value: floor == null ? -9 : floor };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; uniform float uLen; uniform vec3 uSc; varying float vH; varying vec3 vO;')
      .replace('#include <begin_vertex>', 'vH = aH; vO = position * uSc; vec3 transformed = position + (normalize(normal / uSc) * uLen * aH + vec3(0., -uLen * .55 * aH * aH, 0.)) / uSc;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uA; uniform vec3 uB; uniform float uDen; uniform float uFloor; varying float vH; varying vec3 vO;
      float hsh(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      .replace('#include <color_fragment>', `
      if (vO.y < uFloor) discard;
      vec3 q = mat3(.36,.48,-.8, -.8,.6,0., .48,.64,.6) * vO * uDen, id = floor(q), f = fract(q) - .5;
      float r = hsh(id);
      if (vH > .25 + r * .75 || (vH > .15 && length(f) > .75 * (1.15 - vH))) discard;
      float patchy = .5 + .5 * sin(vO.x * 9. + sin(vO.y * 7.) * 2.);
      diffuseColor.rgb = mix(uA * .55, mix(uA, uB, .35 + .3 * patchy + .35 * r), smoothstep(0., .8, vH));`);
  };
  m.customProgramCacheKey = () => 'fur';
  const im = new T.InstancedMesh(g, m, SHELLS), I = new T.Matrix4();
  for (let i = 0; i < SHELLS; i++) im.setMatrixAt(i, I);
  im.receiveShadow = true; im.frustumCulled = false;
  o.add(im);
  return o;
}

// ---------- Stoffmønster til badetøyet ----------
function pattern(kind, a, b) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d'); c.fillStyle = a; c.fillRect(0, 0, 256, 256); c.fillStyle = b;
  if (kind === 'dots') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.beginPath(); c.arc(32 + x * 64 + (y % 2) * 32 - 16, 32 + y * 64, 15, 0, 7); c.fill(); }
  if (kind === 'stripes') for (let i = 0; i < 4; i++) c.fillRect(0, i * 64, 256, 32);
  if (kind === 'vstripes') for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 32, 256);
  if (kind === 'flowers') for (const [x, y, s] of [[60, 70, 1], [190, 50, 0.8], [130, 170, 1.1], [30, 210, 0.7], [225, 200, 0.9]]) {
    for (let k = 0; k < 5; k++) { const v = k * 1.257; c.beginPath(); c.arc(x + Math.cos(v) * 17 * s, y + Math.sin(v) * 17 * s, 13 * s, 0, 7); c.fill(); }
    c.fillStyle = '#FFC933'; c.beginPath(); c.arc(x, y, 9 * s, 0, 7); c.fill(); c.fillStyle = b;
  }
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: t, roughness: 0.8, side: T.DoubleSide });
}

// ---------- Øyne som blunker og ser seg rundt ----------
const WHITE = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1 }), BLACK = mat(0x120c0a, 0.15);
const LID = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
function eye(parent, x, y, z, r, iris, lidMat) {
  const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
  ball(WHITE, 0, 0, 0, r, r * 1.12, r * 0.9, g);
  const look = new T.Group(); g.add(look);
  ball(mat(iris, 0.3), 0, 0, r * 0.52, r * 0.6, r * 0.6, r * 0.42, look);
  ball(BLACK, 0, 0, r * 0.66, r * 0.4, r * 0.42, r * 0.33, look);
  ball(new T.MeshBasicMaterial({ color: 0xffffff }), r * 0.17, r * 0.2, r * 0.93, r * 0.12, r * 0.12, r * 0.05, look);
  const lids = [1, -1].map((s) => { const l = new T.Mesh(LID, lidMat); l.scale.set(r * 1.07, r * 1.2, r * 1.02); const p = new T.Group(); if (s < 0) p.rotation.z = Math.PI; p.add(l); g.add(p); return l; });
  return { look, set(open, squint) { lids[0].rotation.x = 1.45 - open * 2.15; lids[1].rotation.x = -0.65 + (squint || 0) * 0.85; } };
}

// ---------- Felles oppførsel ----------
function rig(root, p, o) {
  const f = {
    root, p, scale: o.scale, id: o.id,
    mood: 'happy', talk: false, look: V3(0, 0, 1), lookX: 0, lookY: 0,
    armL: 0.25, armR: 0.25, armF: 0, sit: 0, walk: 0, sq: 1, lean: 0, wave: 0, ear: 0, earV: 0, lastY: 0, blink: 2, t: Math.random() * 9,
    cur: { armL: 0.25, armR: 0.25, armF: 0, sit: 0, lx: 0, ly: 0, brow: 0, mouth: 0, open: 1, lean: 0 },
    update(dt) {
      f.t += dt; const t = f.t, c = f.cur, k = 1 - Math.exp(-dt * 10);
      for (const n of ['armL', 'armR', 'armF', 'sit', 'lean']) c[n] += (f[n] - c[n]) * k;
      c.lx += (f.lookX - c.lx) * k; c.ly += (f.lookY - c.ly) * k;
      const M = { happy: [0.05, 0, 0.3], wow: [0.45, 0, 0.9], laugh: [0.2, 0, 0.75], angry: [-0.5, 0.35, 0.25], worried: [0.6, 0, 0.12], shut: [0, 0, 0] }[f.mood];
      c.brow += (M[0] - c.brow) * k;
      const mouth = f.talk ? 0.25 + 0.5 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) : f.mood === 'laugh' ? 0.55 + 0.25 * Math.sin(t * 16) : M[2];
      c.mouth += (mouth - c.mouth) * (1 - Math.exp(-dt * 25));
      f.blink -= dt; if (f.blink < -0.13) f.blink = 1.5 + Math.random() * 3;
      const open = f.blink < 0 || f.mood === 'shut' ? 0 : f.mood === 'laugh' ? 0.35 : f.mood === 'wow' ? 1.12 : f.mood === 'angry' ? 0.8 : o.lazy ? 0.84 : 1;
      c.open += (open - c.open) * (1 - Math.exp(-dt * 35));
      p.eyes.forEach((e) => { e.set(c.open, f.mood === 'laugh' ? 1 : 0); e.look.rotation.set(-c.ly * 0.5, c.lx * 0.6, 0); });
      p.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = -s * c.brow * (M[0] < 0 ? 1.1 : 0.7); b.position.y = b.userData.y + (M[0] < 0 ? -0.03 : c.brow * 0.12); });
      p.jaw.rotation.x = c.mouth * 0.55;
      const breathe = Math.sin(t * 2.4) * 0.012, bob = f.mood === 'laugh' ? Math.abs(Math.sin(t * 9)) * 0.04 : 0;
      const w = Math.sin(f.walk);
      root.scale.set(o.scale / Math.sqrt(f.sq), o.scale * f.sq, o.scale / Math.sqrt(f.sq));
      p.upper.position.y = p.hip - c.sit * (p.hip - 0.28) + bob + (f.walk ? Math.abs(Math.cos(f.walk)) * 0.07 : 0);
      p.upper.rotation.set(-c.sit * 0.22 + c.lean, 0, f.walk ? w * 0.07 : Math.sin(t * 1.2) * 0.015);
      p.body.scale.set(p.bs.x * (1 + breathe), p.bs.y * (1 - breathe), p.bs.z * (1 + breathe));
      p.head.rotation.set(c.sit * 0.18 - c.ly * 0.45 + (f.talk ? Math.sin(t * 7) * 0.04 : 0), c.lx * 0.9, Math.sin(t * 0.9) * 0.05);
      p.armL.rotation.set(-c.armF * 1.4 + (f.walk ? w * 0.6 : 0), 0, -(0.2 + c.armL * 2.6) + (f.wave ? 0 : Math.sin(t * 1.7) * 0.03));
      p.armR.rotation.set(-c.armF * 1.4 - (f.walk ? w * 0.6 : 0), 0, 0.2 + c.armR * 2.6 + (f.wave ? Math.sin(t * 11) * 0.35 : 0));
      p.legL.rotation.x = -c.sit * 1.35 + (f.walk ? -w * 0.7 : 0); p.legR.rotation.x = -c.sit * 1.35 + (f.walk ? w * 0.7 : 0);
      p.legL.rotation.z = -c.sit * 0.22; p.legR.rotation.z = c.sit * 0.22;
      p.legL.position.y = p.legR.position.y = p.hip - c.sit * (p.hip - 0.28);
      // ørene henger etter bevegelsen
      const y = root.position.y, vy = dt > 0 ? clamp((y - f.lastY) / dt, -14, 14) : 0; f.lastY = y;
      f.earV += ((-vy * 0.06 - f.ear) * 120 - f.earV * 9) * dt; f.ear = clamp(f.ear + f.earV * dt, -0.9, 0.9);
      p.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (f.ear + Math.sin(t * 1.5 + i) * 0.04); });
      if (p.tail) p.tail.rotation.y = Math.sin(t * 9) * 0.4;
    },
  };
  root.scale.setScalar(o.scale);
  f.update(0.001);
  return f;
}

// ---------- Bukkene ----------
const GOATS = {
  liten: { scale: 0.72, fur: 0xf3e3c4, tip: 0xfffaf0, skin: 0xf0cfae, muzzle: 0xffeedd, horn: 0xcfae7d, hoof: 0x5a4034, iris: 0x3f9ad8, body: [0.4, 0.44, 0.36], head: [0.5, 0.48, 0.44], eye: 0.2, hip: 0.42, arm: 0.085, trunks: ['dots', '#FFC21F', '#F2542D'], hornPts: [[0, 0, 0], [0.03, 0.1, -0.02], [0.07, 0.19, -0.07]], hornR: 0.065 },
  mellom: { scale: 0.92, fur: 0xa8602c, tip: 0xd99350, skin: 0xb9784a, muzzle: 0xf7e0c2, horn: 0xb9996c, hoof: 0x3c2a22, iris: 0x4c9a4a, body: [0.37, 0.52, 0.34], head: [0.4, 0.5, 0.4], eye: 0.165, hip: 0.66, arm: 0.08, trunks: ['vstripes', '#17A6A6', '#F6FBF4'], hornPts: [[0, 0, 0], [0.06, 0.18, -0.04], [0.16, 0.33, -0.14], [0.3, 0.42, -0.28]], hornR: 0.085 },
  stor: { scale: 1.2, fur: 0x4d5364, tip: 0x8c94a8, skin: 0x666d80, muzzle: 0xd9d3cb, horn: 0xc9a873, hoof: 0x2a2226, iris: 0x9a6a2c, body: [0.6, 0.6, 0.48], head: [0.42, 0.44, 0.4], eye: 0.145, hip: 0.5, arm: 0.15, lazy: true, beard: true, trunks: ['flowers', '#D92B3A', '#FFF3E0'], hornPts: [[0, 0, 0], [0.12, 0.2, -0.06], [0.36, 0.26, -0.2], [0.55, 0.06, -0.24], [0.5, -0.2, -0.08], [0.34, -0.22, 0.06]], hornR: 0.135 },
};
function goat(id) {
  const o = GOATS[id], root = new T.Group(), p = { hip: o.hip, eyes: [], brows: [], ears: [] };
  const furM = mat(o.fur, 0.95), skin = mat(o.skin, 0.75), muz = mat(o.muzzle, 0.7), horn = mat(o.horn, 0.45), hoof = mat(o.hoof, 0.35);
  const [bx, by, bz] = o.body, upper = p.upper = new T.Group(); root.add(upper);
  const cy = by * 0.82;
  const body = p.body = fur(ball(furM, 0, cy, 0, bx, by, bz, upper), o.fur, o.tip, 0.075, 46, -by * 0.16); p.bs = body.scale.clone();
  // badebukse
  const cloth = pattern(...o.trunks);
  const tr = new T.Mesh(new T.SphereGeometry(1, 40, 16, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46), cloth);
  tr.scale.set(bx * 1.13 + 0.03, by * 1.06, bz * 1.13 + 0.03); tr.position.y = cy; tr.castShadow = true; upper.add(tr);
  const band = new T.Mesh(new T.TorusGeometry(1, 0.045, 10, 40), mat(0xffffff, 0.7)); band.rotation.x = Math.PI / 2; band.scale.set(bx * 1.13 + 0.02, bz * 1.13 + 0.02, 0.7); band.position.y = cy - by * 0.13; upper.add(band);
  // bein
  for (const s of [-1, 1]) {
    const l = new T.Group(); l.position.set(s * bx * 0.45, o.hip, 0); root.add(l); p[s < 0 ? 'legL' : 'legR'] = l;
    const r = o.arm * 1.12, L = o.hip;
    fur(tube([[0, 0.05, 0], [0, -L * 0.5, 0.015], [0, -L + 0.12, 0]], r * 1.1, r * 0.8, furM, l, 10), o.fur, o.tip, 0.035, 60);
    const short = new T.Mesh(new T.CylinderGeometry(r * 1.5, r * 1.75, L * 0.42, 20, 1, true), cloth); short.position.y = -L * 0.12; short.castShadow = true; l.add(short);
    ball(hoof, 0, -L + 0.07, 0.035, r * 1.25, 0.085, r * 1.6, l);
  }
  // armer
  for (const s of [-1, 1]) {
    const a = new T.Group(); a.position.set(s * bx * 0.82, cy + by * 0.42, 0.02); upper.add(a); p[s < 0 ? 'armL' : 'armR'] = a;
    const L = 0.36 + by * 0.35;
    fur(tube([[0, 0, 0], [s * 0.03, -L * 0.5, 0.03], [0, -L, 0.07]], o.arm * 1.05, o.arm * 0.75, furM, a, 12), o.fur, o.tip, 0.05, 50);
    ball(hoof, 0, -L - 0.04, 0.08, o.arm * 1.05, 0.085, o.arm * 1.15, a);
    if (id === 'liten') { const w = new T.Mesh(new T.TorusGeometry(0.115, 0.07, 14, 28), plastic(0xff6a1f)); w.rotation.x = Math.PI / 2; w.position.set(s * 0.02, -L * 0.36, 0.02); w.castShadow = true; a.add(w); }
  }
  // hodet
  const [hx, hy, hz] = o.head, head = p.head = new T.Group(); head.position.y = cy + by * 0.82 + hy * 0.55; upper.add(head);
  fur(ball(furM, 0, 0, 0, hx, hy, hz, head), o.fur, o.tip, 0.06, 52);
  const mz = -hy * 0.38;                                         // snuten
  ball(muz, 0, mz, hz * 0.82, hx * 0.62, hy * 0.42, hz * 0.62, head);
  ball(mat(id === 'stor' ? 0x3a3034 : 0xd9776c, 0.35), 0, mz + hy * 0.24, hz * 1.36, hx * 0.22, hy * 0.13, hz * 0.13, head);
  const jaw = p.jaw = new T.Group(); jaw.position.set(0, mz - hy * 0.12, hz * 0.5); head.add(jaw);
  ball(muz, 0, -hy * 0.16, hz * 0.3, hx * 0.5, hy * 0.24, hz * 0.48, jaw);
  ball(mat(0x5c1420, 0.5), 0, -hy * 0.035, hz * 0.33, hx * 0.44, hy * 0.15, hz * 0.45, jaw);
  ball(mat(0xf0697a, 0.4), 0, hy * 0.05, hz * 0.45, hx * 0.24, hy * 0.08, hz * 0.3, jaw);
  // smilet følger snuten, med munnvikene opp
  const sm = []; for (let i = -6; i <= 6; i++) { const u = i / 6, y = -0.44 + 0.62 * u * u, x = u * 0.82; sm.push([x * hx * 0.62, mz + y * hy * 0.42, hz * 0.82 + Math.sqrt(Math.max(0, 1 - x * x - y * y)) * hz * 0.63]); }
  tube(sm, 0.016, 0.016, mat(0x54302a, 0.8), head, 24);
  const tooth = new T.BoxGeometry(hx * 0.15, hy * 0.2, 0.035);
  for (const s of id === 'stor' ? [] : [-1, 1]) { const m = new T.Mesh(tooth, mat(0xfffbef, 0.25)); m.position.set(s * hx * (id === 'liten' ? 0.1 : 0.08), mz - hy * 0.25, hz * 1.3); head.add(m); }
  for (const s of [-1, 1]) {
    p.eyes.push(eye(head, s * o.eye * 0.98, hy * 0.24, hz * 0.8, o.eye, o.iris, skin));
    const b = new T.Group(); b.position.set(s * o.eye * 1.02, hy * 0.24 + o.eye * 1.5, hz * 0.88); b.userData.y = b.position.y; head.add(b); p.brows.push(b);
    const bw = o.eye * 0.75, br = id === 'stor' ? 0.05 : 0.03;
    tube([[-bw, -0.02, -0.01], [0, 0.025, 0.02], [bw, -0.02, -0.01]], br, br, mat(id === 'liten' ? 0xc79a5c : id === 'mellom' ? 0x6a3714 : 0x23252e, 0.9), b, 8);
    const e = new T.Group(); e.position.set(s * hx * 0.88, hy * 0.18, -0.02); head.add(e); p.ears.push(e);
    const ear = ball(furM, s * 0.2, -0.05, 0, 0.25, 0.105, 0.055, e); ear.rotation.z = -s * 0.38;
    const inn = ball(mat(0xeaa08c, 0.8), s * 0.21, -0.052, 0.03, 0.19, 0.068, 0.04, e); inn.rotation.z = -s * 0.38;
    const h = tube(o.hornPts.map(([x, y, z]) => [s * x, y, z]), o.hornR, o.hornR * 0.32, horn, head, 40);
    h.position.set(s * hx * 0.42, hy * 0.82, -0.02);
    // riller i hornene
    const cu = new T.CatmullRomCurve3(o.hornPts.map(([x, y, z]) => V3(s * x, y, z))), n = id === 'liten' ? 2 : id === 'mellom' ? 5 : 11;
    for (let i = 1; i <= n; i++) {
      const k = i / (n + 1.5), r = o.hornR * (1 - 0.68 * k), ring = new T.Mesh(new T.TorusGeometry(r, r * 0.17, 8, 18), horn);
      ring.position.copy(cu.getPointAt(k)); ring.quaternion.setFromUnitVectors(V3(0, 0, 1), cu.getTangentAt(k)); h.add(ring);
    }
  }
  // lugg
  const tuft = mat(o.tip, 0.95);
  fur(ball(tuft, 0, hy * 0.92, hz * 0.3, hx * 0.36, hy * 0.2, hz * 0.4, head), o.tip, o.tip, 0.13, 34);
  if (o.beard) { const b = fur(ball(tuft, 0, -hy * 0.62, hz * 0.42, hx * 0.42, hy * 0.42, hz * 0.3, jaw), o.tip, 0xc3c9d8, 0.16, 30); b.rotation.x = -0.15; }
  if (id === 'mellom') {                                          // dykkerbriller i panna
    const g = new T.Group(); g.position.set(0, hy * 0.92, hz * 0.62); g.rotation.x = -0.75; head.add(g);
    for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(0.115, 0.03, 12, 28), plastic(0xff4f8b)); t.position.x = s * 0.14; t.castShadow = true; g.add(t); ball(new T.MeshPhysicalMaterial({ color: 0x59d3ff, roughness: 0.05, clearcoat: 1 }), s * 0.14, 0, 0, 0.11, 0.11, 0.035, g); }
  }
  if (id === 'stor') {                                            // gullkjede
    const c = new T.Mesh(new T.TorusGeometry(1, 0.045, 10, 48), new T.MeshStandardMaterial({ color: 0xffc53a, metalness: 0.9, roughness: 0.25 })); c.scale.set(0.44, 0.36, 0.7); c.position.set(0, cy + by * 0.62, 0.12); c.rotation.x = Math.PI / 2 + 0.55; upper.add(c);
  }
  const tail = p.tail = new T.Group(); tail.position.set(0, cy - by * 0.1, -bz * 1.05); upper.add(tail);
  fur(ball(furM, 0, 0.06, -0.06, 0.1, 0.14, 0.08, tail), o.fur, o.tip, 0.05);
  return rig(root, p, { scale: o.scale, id, lazy: o.lazy });
}

// ---------- Trollet: surt, langneset og i gammeldags badedrakt ----------
function troll() {
  const root = new T.Group(), p = { hip: 0.5, eyes: [], brows: [], ears: [] };
  const sk = mat(0x86a04a, 0.72), dark = mat(0x5e7a34, 0.8), pale = mat(0xb3c26a, 0.7), hair = mat(0x3a2418, 0.95), claw = mat(0xe8dcb8, 0.4);
  const upper = p.upper = new T.Group(); root.add(upper);
  const body = p.body = new T.Group(); upper.add(body); p.bs = V3(1, 1, 1);
  const suit = pattern('stripes', '#F4E9D0', '#7A3FA0'); suit.map.repeat.set(1, 3);
  const prof = [[0.02, 0], [0.42, 0.02], [0.68, 0.2], [0.76, 0.48], [0.66, 0.8], [0.5, 1.04], [0.42, 1.12]].map(([x, y]) => new T.Vector2(x, y));
  const lb = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(40), 44), suit); lb.scale.z = 0.86; lb.castShadow = lb.receiveShadow = true; body.add(lb);
  ball(sk, 0, 1.02, 0, 0.5, 0.26, 0.43, body);
  for (const s of [-1, 1]) {
    const st = tube([[s * 0.32, 0.95, 0.35], [s * 0.36, 1.2, 0.12], [s * 0.32, 1.02, -0.36]], 0.07, 0.07, suit, body, 14);
    st.scale.x = 1;
    const l = new T.Group(); l.position.set(s * 0.33, 0.5, 0); root.add(l); p[s < 0 ? 'legL' : 'legR'] = l;
    tube([[0, 0.08, 0], [0, -0.2, 0.02], [0, -0.38, 0]], 0.18, 0.14, sk, l, 10);
    ball(sk, 0, -0.42, 0.13, 0.19, 0.1, 0.29, l);
    for (let i = -1; i <= 1; i++) ball(claw, i * 0.11, -0.43, 0.39, 0.05, 0.045, 0.06, l);
    const a = new T.Group(); a.position.set(s * 0.52, 1.0, 0.02); upper.add(a); p[s < 0 ? 'armL' : 'armR'] = a;
    tube([[0, 0, 0], [s * 0.1, -0.38, 0.03], [s * 0.03, -0.78, 0.1]], 0.15, 0.115, sk, a, 14);
    ball(sk, s * 0.03, -0.88, 0.12, 0.16, 0.17, 0.13, a);
    for (let i = -1; i <= 1; i++) tube([[s * 0.03 + i * 0.09, -0.95, 0.14], [s * 0.03 + i * 0.12, -1.07, 0.18], [s * 0.03 + i * 0.11, -1.14, 0.24]], 0.052, 0.04, sk, a, 8);
  }
  const head = p.head = new T.Group(); head.position.set(0, 1.42, 0.08); upper.add(head);
  ball(sk, 0, 0.02, 0, 0.6, 0.46, 0.48, head);
  ball(sk, 0, 0.3, -0.04, 0.42, 0.34, 0.4, head);
  // nesen: så lang at den henger
  tube([[0, 0.08, 0.4], [0, 0.06, 0.7], [0, -0.05, 0.94], [0, -0.17, 1.02]], 0.13, 0.17, pale, head, 24);
  ball(pale, 0, -0.17, 1.02, 0.19, 0.18, 0.18, head);
  for (const s of [-1, 1]) ball(pale, s * 0.13, 0.0, 0.52, 0.11, 0.1, 0.12, head);
  ball(dark, 0.09, 0.12, 0.8, 0.045, 0.045, 0.045, head); ball(dark, -0.38, -0.02, 0.36, 0.05, 0.05, 0.04, head);
  const jaw = p.jaw = new T.Group(); jaw.position.set(0, -0.16, 0.12); head.add(jaw);
  ball(sk, 0, -0.16, 0.12, 0.54, 0.2, 0.42, jaw);
  ball(mat(0x4a1020, 0.5), 0, -0.02, 0.16, 0.45, 0.12, 0.36, jaw);
  ball(mat(0xd9566a, 0.4), 0, 0.02, 0.24, 0.24, 0.08, 0.24, jaw);
  tube([[-0.46, 0.0, 0.26], [-0.25, -0.03, 0.47], [0, -0.03, 0.54], [0.25, -0.03, 0.47], [0.46, 0.0, 0.26]], 0.055, 0.055, dark, jaw, 20);
  for (const s of [-1, 1]) { tube([[s * 0.27, -0.02, 0.45], [s * 0.29, 0.1, 0.49], [s * 0.27, 0.2, 0.48]], 0.055, 0.02, claw, jaw, 8); }
  for (const s of [-1, 1]) {
    p.eyes.push(eye(head, s * 0.19, 0.27, 0.33, s < 0 ? 0.175 : 0.155, 0xd98a14, dark));
    const b = new T.Group(); b.position.set(s * 0.2, 0.48, 0.42); b.userData.y = 0.48; head.add(b); p.brows.push(b);
    tube([[-0.17, -0.02, -0.02], [0, 0.03, 0.04], [0.17, -0.02, -0.02]], 0.06, 0.05, hair, b, 8);
    const e = new T.Group(); e.position.set(s * 0.54, 0.1, -0.04); head.add(e); p.ears.push(e);
    tube([[0, 0, 0], [s * 0.2, 0.06, -0.02], [s * 0.42, 0.18, -0.08]], 0.15, 0.03, sk, e, 14).scale.z = 0.5;
    tube([[s * 0.04, 0, 0.07], [s * 0.2, 0.05, 0.06], [s * 0.34, 0.13, 0.02]], 0.08, 0.02, pale, e, 12).scale.z = 0.5;
  }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 0.1 + (i % 3) * 0.07, x = Math.cos(a), z = Math.sin(a); tube([[x * r, 0.56, z * r - 0.06], [x * (r + 0.09), 0.84 + (i % 4) * 0.05, z * (r + 0.09) - 0.06], [x * (r + 0.28), 0.9 + (i % 3) * 0.09, z * (r + 0.28) - 0.04]], 0.075, 0.012, hair, head, 10); }
  tube([[0, 0.25, -0.55], [0.1, 0.05, -0.85], [0.35, 0.05, -1.05], [0.5, 0.3, -1.1]], 0.08, 0.04, sk, upper, 20);
  ball(hair, 0.52, 0.38, -1.1, 0.11, 0.15, 0.11, upper);
  return rig(root, p, { scale: 1.12, id: 'troll' });
}

// ---------- Badering og badeand ----------
function ring(r, a, b) {
  const g = new T.TorusGeometry(r, r * 0.3, 22, 56), col = [], n = g.attributes.position.count, A = new T.Color(a), B = new T.Color(b);
  for (let i = 0; i < n; i++) { const v = Math.atan2(g.attributes.position.getY(i), g.attributes.position.getX(i)); const c = Math.sin(v * 4) > 0 ? A : B; col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.rotateX(Math.PI / 2);
  const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 })); m.castShadow = m.receiveShadow = true;
  return m;
}
const DY = plastic(0xffc814), DO = plastic(0xff7a1a);
function duck() {
  const g = new T.Group();
  ball(DY, 0, 0.26, 0, 0.32, 0.25, 0.4, g); ball(DY, 0, 0.62, 0.17, 0.235, 0.225, 0.23, g);
  const tail = ball(DY, 0, 0.4, -0.37, 0.12, 0.08, 0.17, g); tail.rotation.x = 0.7;
  ball(DO, 0, 0.58, 0.42, 0.13, 0.045, 0.13, g);
  for (const s of [-1, 1]) { ball(BLACK, s * 0.095, 0.69, 0.355, 0.038, 0.05, 0.03, g); const w = ball(DY, s * 0.3, 0.3, -0.05, 0.07, 0.14, 0.22, g); w.rotation.x = 0.3; }
  return g;
}
BF.fig = { goat, troll, ring, duck, ball, tube, mat, plastic, pattern, clamp, V3, GOATS };
})();
