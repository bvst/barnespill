'use strict';
/* Badebukkene – vannkrig på badebroen. Trollet dukker opp i vannet: trykk på det før det rekker å sprute. */
(function () {
const F = BF.fig, S = BF.stage, G = BF.game, A = BF.audio, T = window.THREE, V3 = F.V3, ids = G.GOATS;
const HOLES = [-3.6, 0, 3.6], TZ = 2.5, Y = 1.7, BZ = -1.2, NEED = [2, 3, 4], WAIT = [3.4, 2.9, 2.4];
G.scenes.bridge = {
  fov: 42,
  build(g) {
    G.pool(g, 0, 0.5, 19, 9.5); G.parkBack(g);
    const wood = [F.mat(0xc98d55, 0.75), F.mat(0xb87a45, 0.75)], post = F.plastic(0xe8437a);
    for (let i = -17; i <= 17; i++) { const m = new T.Mesh(new T.BoxGeometry(0.56, 0.16, 2), wood[(i + 40) % 2]); m.position.set(i * 0.6, Y - 0.08 + Math.sin(i * 3) * 0.015, BZ); m.castShadow = m.receiveShadow = true; g.add(m); }
    for (let i = -2; i <= 2; i++) for (const z of [-0.95, 0.95]) { const m = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, z > 0 ? 2.3 : 3.7, 12), post); m.position.set(i * 4.6, z > 0 ? 0.9 : 1.6, BZ + z); m.castShadow = true; g.add(m); F.ball(F.plastic(0xffffff), i * 4.6, z > 0 ? 2.1 : 3.5, BZ + z, 0.19, 0.19, 0.19, g); if (i < 2 && z < 0) F.tube([[i * 4.6, 3.3, BZ + z], [i * 4.6 + 2.3, 2.8, BZ + z], [i * 4.6 + 4.6, 3.3, BZ + z]], 0.06, 0.06, F.mat(0xfff3d6, 0.9), g, 16); }
    this.ducks = [-7.4, 7.2, 1.9].map((x, i) => { const d = F.duck(); d.position.set(x, 0, 3.4 - i * 0.3); g.add(d); return d; });
    // vannpistolene, en i hver størrelse
    this.guns = {}; for (const [i, id] of ids.entries()) { const s = [0.55, 0.75, 1.15][i], q = new T.Group(); q.scale.setScalar(s);
      const a = F.plastic([0x34c3ff, 0xffc21f, 0xff4f2e][i]), b = F.plastic(0x7ccb3a);
      F.tube([[0, 0, -0.3], [0, 0, 0.2], [0, 0, 0.75]], 0.15, 0.1, a, q, 8); F.ball(b, 0, 0.24, 0, 0.17, 0.17, 0.3, q); F.tube([[0, 0, -0.15], [0, -0.2, -0.2], [0, -0.36, -0.22]], 0.09, 0.08, a, q, 6); F.ball(F.mat(0xffffff), 0, 0, 0.85, 0.075, 0.075, 0.08, q); this.guns[id] = q; }
    // hvitt flagg
    const fl = this.flag = new T.Group(); F.tube([[0, 0, 0], [0, 0.8, 0], [0, 1.6, 0]], 0.04, 0.04, wood[0], fl, 4); const c = new T.Mesh(new T.PlaneGeometry(0.9, 0.6, 8, 1), new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.8 })); c.position.set(0.47, 1.28, 0); fl.add(c);
  },
  enter() {
    S.sunAt(V3(0, 1, 0), 11); S.camTo(V3(0, 5, 16), V3(0, 1.8, 0), 0);
    ids.forEach((id, i) => { const f = G.put(id, -11.5 - i * 2, Y, BZ, Math.PI / 2); f.p.upper.add(this.guns[id]); this.guns[id].position.set(0, 0.5 + F.GOATS[id].body[1] * 0.45, F.GOATS[id].body[2] + 0.4); f.armF = 0.95; f.at = null; });
    this.tr = G.put('troll', 0, -4, TZ); this.flag.removeFromParent(); this.raised = 0; this.st = 'none'; this.shots = []; this.over = false; this.last = 1; this.hintOn = 2;
    G.say('bridge_start'); this.next(0);
    G.hint((t) => { if (this.st !== 'up' || this.hintOn <= 0) return null; const p = G.screen(V3(this.tr.root.position.x, 1.5, TZ)); p.s = 1 + Math.sin(t * 8) * 0.15; return p; });
  },
  leave() { ids.forEach((id) => this.guns[id].removeFromParent()); this.flag.removeFromParent(); },
  next(i) {
    this.i = i; this.id = ids[i]; this.hits = 0; const f = this.f = G.act[this.id]; f.at = -5.6; if (this.id === 'mellom') f.mood = 'worried';
    this.show(0, true); this.st = 'talk'; this.tr.mood = 'angry';
    G.say('bridge_who', 'troll'); G.say('bridge_' + this.id, this.id, () => { this.hide(); G.after(0.9, () => this.pop()); });
  },
  show(n, middle) { const r = this.tr.root; r.position.x = HOLES[middle ? 1 : n]; this.raised = 1; this.tr.lookX = 0; S.splash(V3(r.position.x, 0, TZ), 0.12); A.sfx.splash(0.15); },
  hide() { this.raised = 0; this.st = 'none'; S.splash(V3(this.tr.root.position.x, 0, TZ), 0.1); },
  pop() {
    if (this.over) return; let n; do n = Math.floor(Math.random() * 3); while (n === this.last); this.last = n;
    this.show(n); this.st = 'up'; this.tm = WAIT[this.i]; const t = this.tr; t.mood = 'angry'; t.armL = t.armR = 0.95; t.root.rotation.y = F.clamp((this.f.root.position.x - t.root.position.x) * 0.14, -0.8, 0.8); if (Math.random() < 0.6) A.sfx.growl();
  },
  down(p) {
    if (this.st !== 'up') return; const r = this.tr.root.position;
    if (!G.nearest(p, [['t', V3(r.x, 1.3, TZ)]], 0.24)) return;
    this.st = 'hit'; this.hintOn--; const f = this.f, a = f.root.position; f.root.rotation.y = Math.atan2(r.x - a.x, TZ - a.z); A.sfx.squirt(); if (this.i === 2) A.sfx.splash(0.3);
    this.shots.push({ t: 0, d: 0.45, from: () => { const v = V3(); this.guns[this.id].localToWorld(v.set(0, 0, 0.9)); return v; }, to: V3(r.x, 1.75, TZ), n: 3 + this.i * 4, size: 0.07 + this.i * 0.04 });
    G.after(0.35, () => { const t = this.tr; t.mood = 'wow'; t.armL = t.armR = 0.6; S.splash(V3(r.x, 1.6, TZ + 0.3), 0.08 + this.i * 0.1); this.hits++; });
    G.after(1.0, () => { this.hide(); f.mood = 'laugh'; const w = this.hits >= NEED[this.i]; f.at = w ? 6.2 + (2 - this.i) * 1.3 : -5.6 + this.hits * 10.4 / NEED[this.i];
      if (!w) G.after(1.1, () => this.pop()); else { A.sfx.sparkle(); A.sfx.bleat(this.id); if (this.i < 2) G.after(2, () => this.next(this.i + 1)); else G.after(2, () => this.end()); } });
  },
  soak() { // trollet rakk å sprute først: bukken blir våt og ler, og så går det videre
    this.st = 'throw'; const t = this.tr, f = this.f, r = t.root.position, a = f.root.position; t.armF = 0.8; A.sfx.squirt();
    this.shots.push({ t: 0, d: 0.5, from: () => V3(r.x, 2, TZ), to: V3(a.x, a.y + 1.2 * f.scale, BZ), n: 8, size: 0.13 });
    G.after(0.45, () => { f.mood = 'wow'; S.splash(V3(a.x, a.y + 1, BZ + 0.3), 0.2); A.sfx.splash(0.4); f.shake = 1.2; });
    G.after(0.8, () => { t.mood = 'laugh'; if (!A.speaking()) G.say('bridge_wet', 'troll'); else A.sfx.laugh(); }); G.after(2.6, () => { t.armF = 0; f.mood = 'happy'; this.hide(); G.after(1, () => this.pop()); });
  },
  end() {
    this.over = true; const t = this.tr; this.show(0, true); this.st = 'end'; t.root.rotation.y = 0; t.mood = 'worried'; t.armF = 0; t.armR = 0.85; t.armL = 0.1; t.wave = 1; t.p.armR.add(this.flag); this.flag.position.set(0, -0.9, 0.15); this.flag.rotation.set(Math.PI, 0, 0.3);
    G.say('bridge_troll', 'troll', () => { t.mood = 'happy'; ids.forEach((id) => { G.act[id].mood = 'laugh'; }); G.win(); });
  },
  update(dt, t) {
    const e = this.st === 'talk' || this.st === 'end'; S.camTo(e ? V3(0, 3.8, 12.8) : V3(0, 5, 16), e ? V3(0, 1.7, 0) : V3(0, 1.8, 0), dt, 2);
    const r = this.tr.root; r.position.y += ((this.raised ? S.waveY(r.position.x, TZ) - 0.35 : -4) - r.position.y) * Math.min(1, dt * (this.raised ? 7 : 5));
    if (this.st === 'up') { this.tm -= dt; this.tr.armF = this.tm < 0.6 ? 0.2 : 0; r.rotation.z = Math.sin(t * 9) * 0.05; if (this.tm < 0) this.soak(); } else r.rotation.z = 0;
    for (const id of ids) {
      const f = G.act[id], p = f.root.position; f.shake = Math.max(0, (f.shake || 0) - dt); f.root.rotation.z = Math.sin(t * 40) * 0.12 * Math.min(1, f.shake * 2);
      if (f.at != null) { const d = f.at - p.x; if (Math.abs(d) > 0.06) { p.x += Math.sign(d) * Math.min(Math.abs(d), dt * 3.8); const w0 = Math.floor(f.walk / Math.PI); f.walk += dt * 13; if (Math.floor(f.walk / Math.PI) !== w0) A.sfx.step(); f.root.rotation.y += (Math.PI / 2 - 0.35 - f.root.rotation.y) * dt * 8; } else { f.walk = 0; f.root.rotation.y += ((id === this.id && !this.over ? 0.9 : -0.3) - f.root.rotation.y) * (this.st === 'hit' ? 0 : dt * 5); } }
    }
    for (const s of this.shots) { s.t += dt; if (s.t < s.d) { const a = s.from(), T0 = 0.35; for (let i = 0; i < s.n; i++) S.drop(a, V3((s.to.x - a.x) / T0 + S.rnd(-0.4, 0.4), (s.to.y - a.y) / T0 + 6.5 * T0 + S.rnd(-0.4, 0.4), (s.to.z - a.z) / T0 + S.rnd(-0.4, 0.4)), S.rnd(0.6, 1.1) * s.size, T0 + 0.05); } }
    this.shots = this.shots.filter((s) => s.t < s.d);
    this.ducks.forEach((d, i) => { d.position.y = S.waveY(d.position.x, d.position.z) - 0.05; d.rotation.y = Math.sin(t * 0.6 + i * 2); });
  },
};
})();
