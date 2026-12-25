'use strict';
/* Badebukkene – vannsklia. Alle tre bukkene sklir etter tur, den ene raskere enn den andre, og trollet ligger i bassenget nederst. */
(function () {
const F = BF.fig, S = BF.stage, G = BF.game, A = BF.audio, T = window.THREE, V3 = F.V3, ids = G.GOATS;
const RAD = 2.4, N = 640, SPEED = { liten: 15, mellom: 18, stor: 21 };
const curve = new T.CatmullRomCurve3([[0, 31, 6], [0, 30.4, -4], [3, 28.5, -20], [-9, 25.5, -42], [-13, 22.5, -62], [5, 19.5, -84], [15, 16.5, -106], [9, 13.6, -128], [-9, 10.4, -148], [-11, 7.4, -168], [0, 4.8, -186], [0, 3.5, -200]].map((p) => V3(...p)), false, 'centripetal');
const LEN = curve.getLength(), fr = [];
for (let i = 0; i <= N; i++) { const c = curve.getPointAt(i / N), t = curve.getTangentAt(i / N), side = t.clone().cross(V3(0, 1, 0)).normalize(); fr.push({ c, t, side, u: side.clone().cross(t) }); }
function frame(s, out) { const k = F.clamp(s / LEN, 0, 1) * N, i = Math.min(N - 1, Math.floor(k)), f = k - i; out = out || { c: V3(), t: V3(), side: V3(), u: V3() }; for (const n of ['c', 't', 'side', 'u']) out[n].lerpVectors(fr[i][n], fr[i + 1][n], f); return out; }
const place = (f, a, r, out) => out.copy(f.c).addScaledVector(f.side, Math.sin(a) * r).addScaledVector(f.u, -Math.cos(a) * r);
function sweep(r, a0, a1, m, colors, vScale) {
  const J = 22, pos = [], col = [], uv = [], idx = [], p = V3();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= J; j++) {
    const a = a0 + (a1 - a0) * j / J; place(fr[i], a, r, p); pos.push(p.x, p.y, p.z); uv.push(j / J, i / N * LEN * (vScale || 0.1));
    if (colors) { const c = colors[Math.floor(i / N * LEN / 11) % colors.length]; col.push(c.r, c.g, c.b); }
    if (i < N && j < J) { const q = i * (J + 1) + j; idx.push(q, q + 1, q + J + 1, q + 1, q + J + 2, q + J + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (colors) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}
const END = V3(0, 0, -200), LAND = V3(0, 0, -210), TR = V3(3.5, 0, -211);
const M4 = new T.Matrix4(), X = V3(), UP = V3(), P = V3(), f0 = frame(0), f1 = frame(0), f2 = frame(0);
G.scenes.slide = {
  fov: 50,
  build(g) {
    G.pool(g, 0, -213, 30, 25, 300);
    S.backdrop(g, 0, -110);
    const cols = [0xffb21a, 0xff6a3d, 0xff4f8b, 0x9a5bd6, 0x2f8fe8, 0x14b8a6, 0x7ccb3a].map((c) => new T.Color(c));
    const shell = sweep(RAD, -1.72, 1.72, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, side: T.DoubleSide }), cols); shell.castShadow = true; g.add(shell);
    for (const a of [-1.72, 1.72]) { const pts = []; for (let i = 0; i <= N; i += 4) pts.push(place(fr[i], a, RAD, V3())); const rim = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, 0.17, 8), F.plastic(0xffffff)); rim.castShadow = true; g.add(rim); }
    // vannet som renner
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const q = c.getContext('2d'); q.fillStyle = 'rgba(120,225,255,.55)'; q.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 46; i++) { q.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`; const x = Math.random() * 122, y = Math.random() * 256, h = 20 + Math.random() * 60; for (const o of [0, -256]) { q.beginPath(); q.ellipse(x, y + o + h / 2, 1.5 + Math.random() * 2, h / 2, 0, 0, 7); q.fill(); } }
    this.wt = new T.CanvasTexture(c); this.wt.wrapS = this.wt.wrapT = T.RepeatWrapping; this.wt.encoding = T.sRGBEncoding;
    g.add(sweep(RAD - 0.09, -1.0, 1.0, new T.MeshPhysicalMaterial({ map: this.wt, transparent: true, roughness: 0.05, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), null, 0.11));
    // søyler og buer
    const wm = F.mat(0xffffff, 0.5);
    for (let s = 12; s < LEN - 8; s += 21) { const f = frame(s), h = f.c.y - RAD, m = new T.Mesh(new T.CylinderGeometry(0.32, 0.42, h, 12), wm); m.position.set(f.c.x, h / 2, f.c.z); m.castShadow = true; g.add(m); }
    for (let s = 34, i = 0; s < LEN - 20; s += 42, i++) { const f = frame(s), o = new T.Mesh(new T.TorusGeometry(3.7, 0.3, 14, 48, Math.PI), F.plastic([0xffd23a, 0x34c3ff, 0xff5fa2][i % 3])); M4.makeBasis(f.side, f.u, f.t.clone().negate()); o.quaternion.setFromRotationMatrix(M4); o.position.copy(f.c).addScaledVector(f.u, 0.2); o.castShadow = true; g.add(o); }
    // startplattformen
    const pl = new T.Mesh(new T.BoxGeometry(9, 0.6, 7), F.plastic(0xff6a3d)); pl.position.set(0, 28.1, 9); g.add(pl);
    for (const x of [-4, 4]) for (const z of [6.2, 11.8]) { const m = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 36, 10), wm); m.position.set(x, 18, z); g.add(m); }
    const roof = new T.Mesh(new T.ConeGeometry(7.4, 3.6, 4), F.plastic(0x14b8a6)); roof.rotation.y = Math.PI / 4; roof.position.set(0, 37.6, 9); g.add(roof);
    // palmer, parasoller og små bassenger under sklia
    for (let i = 0; i < 26; i++) { const s = 10 + i * (LEN - 26) / 26, f = frame(s), sd = i % 2 ? 1 : -1, x = f.c.x + sd * (9 + (i * 7) % 9), z = f.c.z; if (i % 4 === 3) g.add(S.parasol(x, 0.1, z, [0xf2542d, 0x17a6a6, 0xff4f8b][i % 3], 0xffffff)); else g.add(S.palm(x, 0.1, z, 7 + (i * 5) % 9)); }
    for (const [x, z, r] of [[-26, -60, 10], [24, -40, 9], [28, -125, 11], [-28, -150, 10], [22, -80, 6]]) { const w = new T.Mesh(new T.CircleGeometry(r, 40), F.mat(0x25bfe3, 0.1)); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.26, z); g.add(w); const e = new T.Mesh(new T.TorusGeometry(r, 0.4, 8, 48), wm); e.rotation.x = Math.PI / 2; e.position.set(x, 0.3, z); g.add(e); }
    G.fakeSlide(g, -34, -95, 0xff4f8b, 1.3); G.fakeSlide(g, 38, -165, 0x2f8fe8, 1.4); G.fakeSlide(g, -24, -236, 0xffb21a, 1.1);
    for (const [x, z] of [[-18, -200], [18.5, -203], [-19, -222], [19, -224], [6, -231]]) g.add(S.palm(x, 0.1, z, 7.5));
    // endene, i bølgende rekker
    this.ducks = [];
    for (let i = 0, s = 26; s < LEN - 14; i++, s += i % 6 === 0 ? 11 : 4.4) { const o = F.duck(); o.traverse((m) => { m.castShadow = false; }); this.ducks.push({ o, s, a: Math.sin(Math.floor(i / 6) * 2.4 + (i % 6) * 0.22 + 0.4) * 0.8, i }); g.add(o); }
  },
  enter() { this.total = 0; this.tw = 0; document.getElementById('dn').textContent = '0'; this.run(0); },
  run(i) {
    const id = this.id = ids[i]; this.i = i; this.s = 9; this.a = 0; this.v = 0; this.st = 'ready'; this.tm = 0;
    for (const x of ids) if (x !== id) G.act[x].root.removeFromParent();
    const f = this.f = G.put(id, 0, 0, 0); f.sit = 1; f.armL = f.armR = 0.2; f.mood = id === 'mellom' ? 'worried' : 'happy'; G.wear(id);
    G.put('troll', TR.x, 0, TR.z, Math.PI); const t = G.act.troll; t.sit = 1; t.mood = 'shut'; t.armL = t.armR = 0.45; G.wear('troll'); this.kick = 0;
    this.ducks.forEach((d) => { d.got = 0; d.o.visible = true; d.o.scale.setScalar(1.15); });
    this.pose(0); this.cam(0);
    const go = () => { this.st = 'run'; A.sfx.bleat(id); f.armL = f.armR = 0.85; f.mood = 'wow'; };
    G.say(i ? 'slide_' + id : 'slide_start', id === 'mellom' ? 'mellom' : null, go);
    if (!i) G.hint((t2) => (this.st === 'run' && G.finger()) || this.s > 60 ? null : { x: innerWidth * (0.5 + Math.sin(t2 * 2.4) * 0.22), y: innerHeight * 0.76 }); else G.hint(null);
  },
  pose() {
    frame(this.s, f0); const r = this.f.root, sc = this.f.scale;
    UP.copy(f0.side).multiplyScalar(-Math.sin(this.a)).addScaledVector(f0.u, Math.cos(this.a)).normalize(); X.crossVectors(UP, f0.t);
    M4.makeBasis(X, UP, f0.t); r.quaternion.setFromRotationMatrix(M4); r.rotateY(this.spin || 0);
    // ringen ligger på vannet: jo større ring, jo høyere ligger den i den runde renna
    const R = G.RINGR[this.id]; place(f0, this.a, RAD - 0.1, r.position); r.position.addScaledVector(UP, -G.sitWaist(this.id) * sc + 0.3 * R + (RAD - Math.sqrt(RAD * RAD - R * R)) * 0.9);
  },
  cam(dt) {
    if (this.st === 'ready') { frame(this.s + 7.5, f1); S.camTo(P.copy(f1.c).addScaledVector(f1.side, 2.2).addScaledVector(f1.u, 1.1), this.f.root.position.clone().addScaledVector(f0.u, 1.1), this.tm < 0.05 ? 0 : dt, 3); return; }
    frame(this.s - 7.4, f1); frame(this.s + 7, f2);
    S.camTo(P.copy(f1.c).addScaledVector(f1.u, 3.2).addScaledVector(f1.side, Math.sin(this.a) * 0.9), f2.c.clone().addScaledVector(f2.u, -0.5), dt, dt && this.st === 'run' ? 9 : 0);
  },
  update(dt, t) {
    this.tm += dt; const f = this.f, id = this.id, big = this.i / 2, tr = G.act.troll;
    this.wt.offset.y -= dt * 1.5; S.sunAt(f.root.position, 13, this.st !== 'run');
    for (const d of this.ducks) if (d.o.visible) {
      frame(d.s, f1); place(f1, d.a, RAD - 0.12, d.o.position); UP.copy(f1.c).sub(d.o.position).normalize(); X.crossVectors(UP, f1.t); M4.makeBasis(X.negate(), UP, f1.t.clone().negate()); d.o.quaternion.setFromRotationMatrix(M4); d.o.rotateY(Math.sin(t * 3 + d.i) * 0.4);
      if (d.got) { d.got += dt; const k = d.got / 0.45; d.o.position.addScaledVector(UP, k * 2.6); d.o.scale.setScalar(1.15 * (1 - k * 0.9)); d.o.rotateY(k * 9); if (k >= 1) d.o.visible = false; }
      else if (this.st === 'run' && Math.abs(d.s - this.s - 0.4) < 1.2 && Math.abs(d.a - this.a) < 0.42 + big * 0.12) { d.got = 0.01; this.total++; document.getElementById('dn').textContent = this.total; A.sfx.quack(d.i % 6); f.blink = 0.8; }
    }
    tr.root.position.set(TR.x, S.waveY(TR.x, TR.z) + 0.1 - G.sitWaist('troll') * tr.scale + Math.max(0, this.kick), TR.z);
    if (this.st === 'run') {
      const p = G.finger(), acc = F.clamp(this.tm / 1, 0, 1);
      if (p) G.hint(null);
      // svingene drar bukken ut til siden, og fingeren styrer
      frame(this.s + 3, f2); const bend = f2.t.dot(f0.side) * 5, want = p ? F.clamp(p.nx * 1.5, -1.15, 1.15) : F.clamp(-bend * 0.5, -0.7, 0.7);
      this.v += ((want - this.a) * 42 - this.v * 11) * dt; this.a = F.clamp(this.a + this.v * dt, -1.2, 1.2);
      this.s += SPEED[id] * (0.35 + 0.65 * acc) * dt; this.spin = -this.v * 0.18; f.lookX = -this.v * 0.4; f.armL = 0.8 + Math.sin(t * 9) * 0.1; f.armR = 0.8 + Math.cos(t * 8) * 0.1;
      this.pose(); this.cam(dt);
      for (let i = 0; i < 2 + big * 3; i++) S.drop(f.root.position, V3(f0.side.x * S.rnd(-3, 3) + f0.t.x * 9, S.rnd(1.5, 4.5), f0.side.z * S.rnd(-3, 3) + f0.t.z * 9), S.rnd(0.03, 0.09), 0.5);
      if (this.s >= LEN - 1) { this.st = 'air'; this.tm = 0; this.p0 = f.root.position.clone(); A.sfx.fall(); tr.mood = 'wow'; f.root.rotation.set(0, Math.PI, 0); }
    } else if (this.st === 'ready') { this.pose(); this.cam(dt); f.root.rotateY(0); f.lookY = 0.1; if (id === 'stor') f.lookX = Math.sin(t) * 0.3; }
    else if (this.st === 'air') {
      const k = Math.min(1, this.tm / 1.05); f.root.position.lerpVectors(this.p0, LAND, k); f.root.position.y = this.p0.y * (1 - k) + Math.sin(k * Math.PI) * 3.4; f.root.rotation.set(-k * Math.PI * 2, Math.PI, 0); f.armL = f.armR = 1;
      S.camTo(V3(-2.4, 2.9, -221), V3(0.9, 1.6, -209), dt, this.tm < 0.06 ? 0 : 4); if (this.tm < 0.06) S.camTo(V3(-2.4, 2.9, -221), V3(0.5, 3.4, -205), 0);
      if (k >= 1) this.splash();
    } else {
      f.root.position.set(LAND.x - 1, S.waveY(LAND.x, LAND.z) + 0.08 - G.sitWaist(id) * f.scale - Math.max(0, 1.4 - this.tm * 1.8), LAND.z); f.root.rotation.set(0, Math.PI - 0.3, Math.sin(t * 2) * 0.05);
      this.kv = (this.kv || 0) - 15 * dt; this.kick = Math.max(0, this.kick + this.kv * dt); if (this.kick === 0) { if (this.kv < -5) { S.splash(TR, 0.5); A.sfx.splash(0.5); S.shake(0.4); } this.kv = 0; }
      tr.root.rotation.set(0, Math.PI + 0.3, this.kick > 0.2 ? Math.sin(t * 13) * 0.25 : Math.sin(t * 1.7) * 0.05);
      S.camTo(V3(-0.6, 2.3, -219.4), V3(1.1, 1.4, -209.5), dt, 2.2);
    }
  },
  splash() {
    const id = this.id, i = this.i, f = this.f, tr = G.act.troll; this.st = 'pool'; this.tm = 0; f.armL = f.armR = 0.5; f.mood = 'laugh';
    S.splash(V3(0, 0, -210), 0.15 + i * 0.42); A.sfx.splash(0.2 + i * 0.4); S.shake(0.2 + i * 0.5); this.kv = [2.5, 5.5, 8.4][i]; this.kick = 0.01; tr.mood = 'wow'; tr.armL = tr.armR = 0.9;
    G.after(1.7, () => { tr.mood = 'angry'; tr.armL = tr.armR = 0.35; tr.lookX = 0.7; A.sfx.growl(); f.lookX = -0.6; });
    G.after(2.0, () => {
      if (i < 2) { G.say('slide_who', 'troll', () => { f.mood = 'happy'; }); G.say('slide_a_' + id, id, () => G.after(0.5, () => this.run(i + 1))); }
      else { G.say('slide_a_stor', id); G.say('slide_troll', 'troll', () => { f.mood = 'laugh'; G.win(); }); }
    });
  },
};
BF.slideLen = LEN;
})();
