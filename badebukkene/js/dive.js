'use strict';
/* Badebukkene – stupetårnet: velg bukk og høyde, og lag så store plask at bøtta over trollet blir full. */
(function () {
const F = BF.fig, S = BF.stage, G = BF.game, A = BF.audio, T = window.THREE, V3 = F.V3, ids = G.GOATS;
const HOME = { liten: V3(-6.9, 0.16, -3.7), mellom: V3(-5.3, 0.16, -4.3), stor: V3(-3.2, 0.16, -4.5) }, TX = 6.7, BZ = -0.6, BY = [2, 4.1, 6.2], TROLL = V3(-0.6, 0, 0.9), NEED = 14;
G.scenes.dive = {
  fov: 42,
  build(g) {
    G.pool(g, 0, 0, 11.4, 6.6); G.parkBack(g);
    const wm = F.mat(0xffffff, 0.4), cols = [0xffc21f, 0xff6a3d, 0xe8437a]; this.boards = [];
    for (const [x, z] of [[TX, BZ - 0.75], [TX, BZ + 0.75], [TX + 1.5, BZ - 0.75], [TX + 1.5, BZ + 0.75]]) { const m = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 7.4, 10), wm); m.position.set(x, 3.7, z); m.castShadow = true; g.add(m); }
    for (let y = 0.5; y < 6.4; y += 0.42) { const m = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1.5, 8), F.mat(0xc8d4de, 0.3)); m.rotation.x = Math.PI / 2; m.position.set(TX, y, BZ); g.add(m); }
    BY.forEach((y, i) => { const m = F.plastic(cols[i]), b = new T.Mesh(new T.BoxGeometry(4.2, 0.2, 1.35), m); b.position.set(TX - 0.7, y, BZ); b.castShadow = b.receiveShadow = true; g.add(b); this.boards.push(b); });
    // bøtta
    F.tube([[-0.6, 0, -6], [-0.6, 5, -6], [-0.6, 7.6, -4.4], [-0.6, 7.7, -1.5], [-0.6, 7.6, 0.9]], 0.16, 0.12, F.plastic(0x7a3fa0), g, 40);
    const b = this.bucket = new T.Group(); b.position.set(TROLL.x, 6.3, TROLL.z); g.add(b);
    const wall = new T.Mesh(new T.CylinderGeometry(1.05, 0.78, 1.7, 36, 1, true), new T.MeshPhysicalMaterial({ color: 0xff8fb8, roughness: 0.15, transparent: true, opacity: 0.42, side: T.DoubleSide, clearcoat: 1, depthWrite: false })); b.add(wall);
    const bot = new T.Mesh(new T.CylinderGeometry(0.79, 0.79, 0.1, 36), F.plastic(0xe8437a)); bot.position.y = -0.85; b.add(bot);
    const rim = new T.Mesh(new T.TorusGeometry(1.05, 0.09, 12, 40), F.plastic(0xe8437a)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.85; rim.castShadow = true; b.add(rim);
    const h = new T.Mesh(new T.TorusGeometry(1.05, 0.05, 10, 40, Math.PI), F.plastic(0xffffff)); h.position.y = 0.85; b.add(h);
    this.lvl = new T.Mesh(new T.CylinderGeometry(1, 0.76, 1, 36), new T.MeshPhysicalMaterial({ color: 0x1fb4ea, roughness: 0.05, clearcoat: 1 })); b.add(this.lvl);
    // luftmadrassen
    const mm = this.mat = new T.Group(); g.add(mm);
    for (let i = 0; i < 6; i++) { const c = new T.Mesh(new T.CapsuleGeometry(0.24, 3.1, 8, 16), F.plastic(i % 2 ? 0xffffff : 0xff8a3d)); c.rotation.z = Math.PI / 2; c.position.z = (i - 2.5) * 0.4; c.castShadow = true; mm.add(c); }
  },
  enter() {
    S.sunAt(V3(0, 1, 0), 11); S.camTo(V3(0, 6.2, 17.5), V3(0, 2.9, 0), 0);
    ids.forEach((id) => { G.put(id, HOME[id].x, HOME[id].y, HOME[id].z, 0.35).lookX = 0.4; }); G.act.stor.root.rotation.y = 0.1;
    const tr = G.put('troll', 0, 0, 0); tr.mood = 'shut'; tr.armL = tr.armR = 0.45; tr.root.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    this.fill = 0; this.show = 0; this.sel = null; this.jump = null; this.awake = false; this.tip = 0; this.bucket.rotation.z = 0; this.sn = 1; this.rock = 0; this.n = 0;
    G.say('dive_start'); G.say('dive_pick');
    G.hint((t) => { if (this.jump || this.awake) return null; const p = G.screen(this.sel ? V3(TX - 2.2, BY[this.n % 3] + 0.3, BZ) : HOME[ids[this.n % 3]].clone().add(V3(0, 1.2, 0))); p.s = 1 + Math.sin(t * 6) * 0.12; return p; });
  },
  down(p) {
    if (this.jump || this.awake) return;
    const list = ids.map((id) => ['g' + id, HOME[id].clone().add(V3(0, 1.1 * G.act[id].scale, 0))]); BY.forEach((y, i) => list.push(['b' + i, V3(TX - 1.2, y + 0.3, BZ)]));
    const h = G.nearest(p, list, 0.17); if (!h) return;
    if (h[0] === 'g') { this.pick(h.slice(1)); return; }
    if (!this.sel) this.pick(ids[this.n % 3], true);
    G.act[this.sel].mood = 'happy'; this.jump = { id: this.sel, h: +h[1], st: 'run', t: 0 }; this.sel = null; A.stopVoice(); A.sfx.pop();
  },
  pick(id, quiet) { for (const i of ids) { G.act[i].armL = G.act[i].armR = 0.12; } this.sel = id; const f = G.act[id]; f.armL = f.armR = 0.9; A.sfx.bleat(id); if (!quiet && this.n < 2) { A.stopVoice(); G.say('dive_board'); } },
  update(dt, t) {
    const tr = G.act.troll, w = S.waveY(TROLL.x, TROLL.z); this.rock *= 1 - dt * 0.8;
    const j = this.jump;
    S.camTo(j && j.st === 'air' ? V3(1.4, 4.6, 14.5) : V3(0, 6.2, 17.5), j && j.st === 'air' ? V3(1.6, 2.2, 0) : V3(0, 2.9, 0), dt, 2.5);
    this.boards.forEach((b, i) => { const on = this.sel && !j; b.material.emissive.copy(b.material.color); b.material.emissiveIntensity = on ? 0.3 + 0.3 * Math.sin(t * 6 - i) : 0; b.rotation.z = j && j.h === i && j.st === 'air' ? Math.sin(j.t * 30) * 0.07 * Math.exp(-j.t * 5) : 0; });
    for (const id of ids) if (!(j && j.id === id)) { const f = G.act[id]; f.root.position.copy(HOME[id]); if (this.sel === id) f.root.position.y += Math.abs(Math.sin(t * 6)) * 0.3; }
    // trollet på madrassen
    if (!this.awake) { const r = Math.sin(t * 7) * this.rock; this.mat.position.set(TROLL.x, w + 0.14 + Math.abs(r) * 0.8, TROLL.z); this.mat.rotation.set(r, 0, r * 0.4); tr.root.position.set(TROLL.x + 1.15, w + 0.75 + Math.abs(r) * 0.8, TROLL.z); if ((this.sn -= dt) < 0) { this.sn = 2.6; if (!A.speaking()) A.sfx.snore(); } }
    else { this.mat.position.set(TROLL.x, w + 0.14, TROLL.z); tr.root.position.set(TROLL.x, w + 0.02, TROLL.z - 0.1); }
    // vannet i bøtta
    this.show += (this.fill / NEED - this.show) * Math.min(1, dt * 2.5); const l = Math.min(1, this.show); this.lvl.visible = l > 0.02 && this.tip < 1; this.lvl.scale.set(0.78 + 0.18 * l, 1.5 * l, 0.78 + 0.18 * l); this.lvl.position.y = -0.8 + 0.75 * l;
    if (this.tip > 0) { this.tip += dt; this.bucket.rotation.z = Math.min(2.6, this.tip * 5) ; if (this.tip > 0.35 && this.tip < 1.7) for (let i = 0; i < 9; i++) S.drop(V3(TROLL.x + S.rnd(-0.8, 0.8), 5.9, TROLL.z + S.rnd(-0.6, 0.6)), V3(S.rnd(-0.6, 0.6), -5, S.rnd(-0.6, 0.6)), S.rnd(0.12, 0.3), 1, 0, { floor: 0.1 }); }
    else this.bucket.rotation.z = Math.sin(t * 1.1) * 0.04 + this.rock * 0.2 * Math.sin(t * 5);
    if (j && j.st !== 'wait') this.step(j, dt);
  },
  step(j, dt) {
    const f = G.act[j.id], r = f.root, h = HOME[j.id], y = BY[j.h] + 0.1, i = ids.indexOf(j.id); j.t += dt;
    if (j.st === 'run') { const k = Math.min(1, j.t / 1.1); f.walk += dt * 20; f.armL = f.armR = 0.2; r.rotation.y = Math.PI / 2; r.position.set(h.x + (TX - 0.5 - h.x) * k, h.y + Math.abs(Math.sin(f.walk)) * 0.12, h.z + (BZ - 0.3 - h.z) * Math.max(0, k * 5 - 4)); if (k >= 1) { j.st = 'climb'; j.t = 0; } }
    else if (j.st === 'climb') { const d = 0.35 + j.h * 0.4, k = Math.min(1, j.t / d); f.walk += dt * 16; f.armL = f.armR = 0.95; r.rotation.y = Math.PI / 2; r.position.set(TX - 0.5, 0.16 + (y - 0.16) * k, BZ); if (k >= 1) { j.st = 'out'; j.t = 0; f.walk = 0; f.mood = j.id === 'mellom' && j.h ? 'worried' : 'happy'; } }
    else if (j.st === 'out') { const k = Math.min(1, j.t / 0.6); f.walk = k < 1 ? f.walk + dt * 13 : 0; f.armL = f.armR = 0.2; r.rotation.y = -Math.PI / 2 + 0.5; r.position.set(TX - 0.5 - 1.9 * k, y, BZ); if (j.t > 0.6) f.sq = 1 - Math.sin(Math.min(1, (j.t - 0.6) / 0.35) * Math.PI) * 0.25; if (j.t > 0.95) { j.st = 'air'; j.t = 0; f.sq = 1; f.mood = 'wow'; f.sit = 1; f.armL = f.armR = 0.9; A.sfx.boing(); A.sfx.fall(); } }
    else if (j.st === 'air') { const d = 0.85 + j.h * 0.18, k = j.t / d, vy = 5.2; r.position.set(TX - 2.4 - 1.2 * k, y + vy * k * (1 - k) - y * k * k, BZ + 0.7 * k); r.rotation.set(0, -Math.PI / 2 + 0.6, 0); r.rotateX(-k * Math.PI * 2 * (j.h ? 1 : 0) * (j.h || 1)); if (k >= 1) this.splash(j, i); }
    else if (j.st === 'under') { r.position.set(3.1, -3.4, 0.1); r.rotation.set(0, 0, 0); if (j.t > 0.55) { j.st = 'up'; j.t = 0; f.mood = 'laugh'; f.sit = 0; f.armL = f.armR = 0.9; S.splash(V3(3.1, 0, 0.1), 0.05); } }
    else if (j.st === 'up') { r.position.set(3.1, S.waveY(3.1, 0.1) - 0.9 * f.scale + Math.min(1, j.t * 5) * 0.2, 0.1); if (j.t > 0.9) { j.st = 'hop'; j.t = 0; f.sit = 0.5; } }
    else if (j.st === 'hop') { const k = Math.min(1, j.t / 0.85); r.position.set(3.1 + (h.x - 3.1) * k, -0.6 + (h.y + 0.6) * k + Math.sin(k * Math.PI) * 3.2, 0.1 + (h.z - 0.1) * k); r.rotation.y = k * Math.PI * 2 + 0.35 * k; if (k >= 1) { G.reset(j.id); r.position.copy(h); r.rotation.y = 0.3; f.lookX = 0.4; A.sfx.step(); this.jump = null; if (this.fill >= NEED) this.full(); } }
  },
  splash(j, i) {
    const p = i + 1 + j.h + 1, k = (p - 2) / 4; this.n++; this.fill += p; this.rock = 0.06 + k * 0.25; j.st = 'under'; j.t = 0;
    S.splash(V3(3.1, 0, 0.1), k); A.sfx.splash(k); S.shake(k * 0.8);
    for (let n = 0; n < 25 + p * 12; n++) { const a = S.rnd(0.95, 1.2); S.drop(V3(3.1, 0.2, 0.2), V3((TROLL.x - 3.1) / a + S.rnd(-0.5, 0.5), (7.2 + 6.5 * a * a) / a + S.rnd(-0.3, 0.5), 0.75 / a + S.rnd(-0.5, 0.5)), S.rnd(0.06, 0.15), a); }
    G.say(k < 0.34 ? 'dive_small' : k < 0.9 ? 'dive_mid' : 'dive_big');
  },
  full() {
    this.jump = { st: 'wait', id: 'x' }; G.say('dive_full', null, () => {
      this.jump = null; this.awake = true; this.tip = 0.01; A.sfx.creak(); const tr = G.act.troll; tr.root.rotation.set(0, 0.2, 0); tr.sit = 1; tr.mood = 'wow'; tr.armL = tr.armR = 0.95;
      G.after(0.5, () => { S.splash(V3(TROLL.x, 0.3, TROLL.z), 0.7); A.sfx.splash(1); S.shake(0.8); ids.forEach((id) => { const f = G.act[id]; f.mood = 'laugh'; f.armL = f.armR = 0.7; }); });
      G.after(2.1, () => { tr.mood = 'angry'; tr.armL = tr.armR = 0.4; G.say('dive_troll', 'troll', () => { tr.mood = 'laugh'; A.sfx.laugh(); G.win(); }); });
    });
  },
};
})();
