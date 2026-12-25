'use strict';
/* Badebukkene – garderoben: hvilken badering passer til hvilken bukk? For liten ring spretter av, for stor ring detter ned. */
(function () {
const F = BF.fig, S = BF.stage, G = BF.game, A = BF.audio, T = window.THREE, V3 = F.V3, ids = G.GOATS;
const GX = { liten: -3.3, mellom: 0, stor: 3.3 }, SPOT = [-3.4, 0, 3.4], FZ = 3.1;
G.scenes.ring = {
  fov: 40,
  build(g) {
    const fl = S.tiles(60, 40, '#bfeae6', '#6fcac6', 2.4); g.add(fl);
    const wall = new T.Mesh(new T.PlaneGeometry(60, 16), F.mat(0xf7d9a4, 0.9)); wall.position.set(0, 8, -3.4); wall.receiveShadow = true; g.add(wall);
    const cols = [0xff7f50, 0x22b8b0, 0xffc53a, 0xef5a92, 0x5aa9e6];
    for (let i = -5; i <= 5; i++) { // skap
      const c = new T.Mesh(new T.BoxGeometry(1.75, 4.1, 0.8), F.plastic(cols[(i + 10) % 5])); c.position.set(i * 1.85, 2.05, -3); c.castShadow = c.receiveShadow = true; g.add(c);
      const k = F.ball(F.mat(0xffffff, 0.2, { metalness: 0.6 }), i * 1.85 + 0.6, 2, -2.55, 0.09, 0.09, 0.09, g);
      for (let s = 0; s < 3; s++) { const b = new T.Mesh(new T.BoxGeometry(0.8, 0.07, 0.05), F.mat(0x335, 0.8)); b.position.set(i * 1.85, 3.4 - s * 0.2, -2.6); g.add(b); }
    }
    const bench = new T.Mesh(new T.BoxGeometry(12, 0.22, 0.9), F.mat(0xc98d55, 0.7)); bench.position.set(0, 0.75, -1.9); bench.castShadow = true; g.add(bench);
    for (const x of [-5, 0, 5]) { const b = new T.Mesh(new T.BoxGeometry(0.2, 0.7, 0.7), F.mat(0x9a6537)); b.position.set(x, 0.35, -1.9); g.add(b); }
    const d = F.duck(); d.position.set(-5, 0.86, -1.9); d.rotation.y = 0.5; g.add(d);
  },
  enter(g) {
    S.sunAt(V3(0, 0.5, 0.5), 9); S.camTo(V3(0, 3.6, 12), V3(0, 1.35, 0.6), 0);
    ids.forEach((id) => { G.put(id, GX[id], 0, 0).lookY = -0.4; }); G.act.liten.wave = 1; G.act.liten.armR = 0.8;
    const order = [['stor', 'liten', 'mellom'], ['mellom', 'stor', 'liten'], ['stor', 'mellom', 'liten']][Math.floor(Math.random() * 3)];
    this.r = {}; order.forEach((id, i) => { const o = G.rings[id]; g.add(o); o.visible = true; o.scale.setScalar(1); o.rotation.set(0, 0, 0); this.r[id] = { o, home: V3(SPOT[i], 0.2, FZ), st: 'home', v: 0, t: 0 }; o.position.copy(this.r[id].home); });
    this.held = null; this.tries = 0; G.say('ring_start');
    G.hint((t) => { const id = ids.find((i) => this.r[i].st === 'home'); if (!id || this.busy()) return null; const k = (t * 0.55) % 1, a = G.screen(this.r[id].home), b = G.screen(V3(GX[id], 1, 0)); const e = Math.min(1, k * 1.5); return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }; });
  },
  busy() { return ids.some((i) => ['fly', 'drop', 'pop', 'back'].includes(this.r[i].st)); },
  down(p) { const id = G.nearest(p, ids.filter((i) => this.r[i].st === 'home').map((i) => [i, this.r[i].o.position]), 0.2); if (id) { this.held = id; this.r[id].st = 'held'; A.sfx.pop(); this.move(p); } },
  move(p) { if (this.held) { const q = G.onPlane(p, 1.6); q.y = Math.max(0.2, q.y); this.r[this.held].to = q; } },
  up(p) {
    const id = this.held; this.held = null; if (!id) return; const R = this.r[id];
    const g = G.nearest(p, ids.filter((i) => this.r[i].on !== true).map((i) => [i, V3(GX[i], 1, 0)]), 0.2);
    if (!g) { R.st = 'back'; return; }
    R.goat = g; R.st = 'fly'; R.t = 0; R.from = R.o.position.clone();
  },
  land(id) {
    const R = this.r[id], g = R.goat, f = G.act[g], a = ids.indexOf(id), b = ids.indexOf(g);
    if (a === b) { R.st = 'on'; R.on = true; G.wear(id); f.mood = 'laugh'; f.armL = f.armR = 0.75; f.hop = 0.8; A.sfx.sparkle(); A.sfx.bleat(id); G.say('ring_ok_' + id, id);
      if (ids.every((i) => this.r[i].on)) { G.say('ring_done', null, () => G.win()); G.hint(null); } return; }
    f.mood = 'wow'; G.after(1.4, () => { if (!this.r[g].on) f.mood = 'happy'; });
    if (a < b) { R.st = 'pop'; R.t = 0; A.sfx.boing(); f.sq = 1.25; G.say('ring_small'); } else { R.st = 'drop'; R.t = 0; A.sfx.fall(); G.say('ring_big'); }
  },
  update(dt, t) {
    S.camTo(V3(Math.sin(t * 0.3) * 0.4, 3.6, 12), V3(0, 1.35, 0.6), dt, 2);
    for (const id of ids) {
      const R = this.r[id], o = R.o, f = G.act[id]; f.hop = Math.max(0, (f.hop || 0) - dt); f.root.position.y = Math.abs(Math.sin(f.hop / 0.8 * Math.PI * 2)) * 0.5;
      f.sq += (1 - f.sq) * Math.min(1, dt * 6);
      const h = this.held; if (h) { const d = this.r[h].o.position; f.lookX = F.clamp((d.x - GX[id]) / 3, -1, 1); f.lookY = F.clamp((d.y - 1.4 * f.scale) / 2, -1, 0.6); } else { f.lookX *= 0.95; f.lookY *= 0.95; }
      R.t += dt;
      if (R.st === 'home') { o.position.copy(R.home); o.position.y += Math.abs(Math.sin(t * 2.5 + R.home.x)) * 0.1; o.rotation.set(0, 0, 0); }
      if (R.st === 'held' && R.to) { o.position.lerp(R.to, Math.min(1, dt * 18)); o.rotation.x = 0.5; }
      if (R.st === 'back') { o.position.lerp(R.home, Math.min(1, dt * 9)); o.rotation.x *= 0.85; o.rotation.z *= 0.85; if (o.position.distanceTo(R.home) < 0.06) R.st = 'home'; }
      if (R.st === 'fly') { const g = G.act[R.goat], k = Math.min(1, R.t / 0.55), top = V3(GX[R.goat], 2.9 * g.scale, 0), w = V3(GX[R.goat], G.WAIST[R.goat] * g.scale * (ids.indexOf(id) < ids.indexOf(R.goat) ? 2.3 : 1), 0);
        if (k < 0.6) o.position.lerpVectors(R.from, top, k / 0.6); else o.position.lerpVectors(top, w, (k - 0.6) / 0.4); o.rotation.x *= 0.85; if (k >= 1) this.land(id); }
      if (R.st === 'pop') { const k = R.t / 0.9; o.position.lerpVectors(V3(GX[R.goat], 2, 0), R.home, Math.min(1, k)); o.position.y += Math.sin(Math.min(1, k) * Math.PI) * 3; o.rotation.x = k * 6.28; if (k >= 1) R.st = 'back'; }
      if (R.st === 'drop') { const k = R.t; o.position.y = Math.max(0.2, G.WAIST[R.goat] * G.act[R.goat].scale - k * k * 5); o.rotation.z = Math.sin(k * 16) * Math.max(0, 0.35 - k * 0.3); if (k > 1.1) R.st = 'back'; }
    }
  },
};
})();
