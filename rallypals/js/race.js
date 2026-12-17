// A single race: physics, AI opponents, laps, tutorial hints and rendering.
(function (RG) {
  'use strict';
  const STEP = 1 / 120;
  const CAR_R = 23;
  const AI_BASE_SPEED = 480;

  class Race {
    // opts: { trackIndex, charId, vehicleId, settings, onFinish, demo }
    constructor(opts) {
      this.opts = opts;
      this.demo = !!opts.demo;
      this.ti = opts.trackIndex;
      this.def = RG.TRACKS[this.ti];
      this.T = RG.getTrack(this.ti);
      this.theme = this.T.theme;
      this.laps = this.demo ? 9999 : this.def.laps;
      this.cars = [];
      this.particles = [];
      this.time = 0;
      this.acc = 0;
      this.state = this.demo ? 'racing' : 'countdown';
      this.count = 3.5;
      this.lastBeep = 4;
      this.goTimer = 0;
      this.finishOrder = [];
      this.endTimer = 0;
      this.ended = false;
      this.paused = false;
      this.msg = null;
      this.hint = null;
      this.wrongT = 0;
      this.pattern = null;
      // lobsters: hide in the hedges / walk on the beach, run when a car comes
      this.lobsters = this.T.lobsterHomes.map((h, i) => ({
        hx: h.x, hy: h.y, x: h.x, y: h.y, a: Math.random() * 6.28, state: 'home', t: Math.random() * 3,
        beach: !!h.beach, claw: Math.random() * 6, id: i,
      }));

      const others = RG.shuffle(RG.CHARACTERS.filter((c) => c.id !== opts.charId).slice());
      for (let i = 0; i < 4; i++) {
        const veh = RG.VEHICLES[Math.floor(Math.random() * RG.VEHICLES.length)];
        const car = this.makeCar(others[i], veh, false, i);
        car.ai.skill = this.def.ai[i];
        this.cars.push(car);
      }
      this.player = this.makeCar(RG.charById(opts.charId), RG.vehById(opts.vehicleId), !this.demo, 4);
      if (this.demo) this.player.ai.skill = 0.75;
      this.cars.push(this.player);

      const p = this.player;
      this.cam = { x: p.x, y: p.y, heading: p.angle, zoomMul: 1 };
      this.tut = this.def.tutorial && !this.demo
        ? { stage: 0, t: 0, gasTime: 0, steerTime: 0, offShown: -99, offT: 0, stuckT: 0 } : null;
    }

    makeCar(ch, veh, isPlayer, grid) {
      const T = this.T;
      const row = Math.floor(grid / 2);
      const idx = (T.N - 6 - row * 11) % T.N;
      const s = T.s[idx];
      const side = grid === 4 ? 0 : (grid % 2 ? 1 : -1);
      const lat = side * T.width * 0.22;
      const stats = RG.vehicleStats(veh);
      return {
        ch, veh, stats, isPlayer,
        name: ch.name, color: ch.color,
        x: s.x - s.ty * lat, y: s.y + s.tx * lat,
        angle: Math.atan2(s.ty, s.tx),
        vx: 0, vy: 0, speed: 0,
        steer: 0, throttle: 0, brake: 0,
        idx, lap: 0, maxLap: 0, progress: idx, latDist: lat, offroad: false,
        finished: false, finishTime: null, place: grid + 1,
        boost: 0, boostCd: 0, spin: 0, spinDir: 1, oilCd: 0, air: 0, airMax: 1, splash: 0, splashIdx: 0,
        skillNow: 1,
        ai: { skill: 0.7, phase: Math.random() * 6, wander: 0.3 + Math.random() * 0.4, offset: Math.random() * 2 - 1, stuck: 0, reverse: 0, route: null, scj: 0, scLap: {} },
        dims: RG.VEHICLE_DIMS[veh.id],
      };
    }

    // ------------------------------------------------------------ update
    update(dt, input) {
      if (this.paused) return;
      this.acc += Math.min(dt, 0.1);
      while (this.acc >= STEP) {
        this.step(STEP, input);
        this.acc -= STEP;
      }
      this.updateCamera(dt);
      this.updateParticles(dt);
      if (!this.demo) {
        const p = this.player;
        RG.audio.setEngine(Math.abs(p.speed) / p.stats.maxSpeed, true);
      }
    }

    step(dt, input) {
      if (this.state === 'countdown') {
        this.count -= dt;
        const c = Math.ceil(this.count);
        if (c < this.lastBeep && c >= 1 && c <= 3) { this.lastBeep = c; RG.audio.beep(false); }
        if (this.count <= 0) {
          this.state = 'racing'; this.goTimer = 1.2; RG.audio.beep(true);
          if (!this.tut) this.say(RG.SAY.go); // on the tutorial track the first hint starts with "Kjør!"
        }
      } else {
        this.time += dt;
      }
      if (this.goTimer > 0) this.goTimer -= dt;

      for (const car of this.cars) {
        if (car.isPlayer && !car.finished) this.playerControl(car, input, dt);
        else this.aiControl(car, dt);
        this.physics(car, dt);
      }
      this.collide();
      for (const car of this.cars) {
        this.trackPos(car);
        this.items(car);
        this.checkLap(car);
      }
      this.computePlaces();
      this.updateLobsters(dt);
      if (!this.demo) {
        this.wrongWay(dt);
        if (this.tut) this.tutorial(dt);
        const ht = this.hint && this.hint.text;
        if (ht !== this.lastHint) {
          this.lastHint = ht;
          // each hint is said when it appears, but the same one at most every 20 s
          if (ht) this.say(ht in RG.SAY.hints ? RG.SAY.hints[ht] : ht, 20);
        }
        if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
        if (this.player.finished) {
          this.endTimer += dt;
          if (this.endTimer > 3.2 && !this.ended) {
            this.ended = true;
            if (this.opts.onFinish) this.opts.onFinish(this.results());
          }
        }
      }
    }

    playerControl(car, input, dt) {
      const target = input.steer;
      // gentle steering ramp: a short tap only nudges the car,
      // holding the button turns fully after about a third of a second
      const rate = (target === 0 ? 8 : 3.5) * dt;
      if (car.steer < target) car.steer = Math.min(target, car.steer + rate);
      else if (car.steer > target) car.steer = Math.max(target, car.steer - rate);
      const auto = this.opts.settings && this.opts.settings.autoGas;
      car.throttle = (input.gas || auto) && !input.brake ? 1 : 0;
      car.brake = input.brake ? 1 : 0;
    }

    aiControl(car, dt) {
      const T = this.T, N = T.N, st = car.stats, ai = car.ai;
      const spd = Math.max(0, car.speed);
      ai.phase += dt * ai.wander;
      const latT = Math.sin(ai.phase) * T.width * 0.2 + ai.offset * T.width * 0.08;
      const look = Math.floor((80 + spd * 0.35) / T.step);

      // sometimes decide to take a shortcut when one is coming up
      if (ai.route == null) {
        T.shortcuts.forEach((sc, k) => {
          const dA = (sc.a - car.idx + N) % N;
          if (dA > 12 && dA < 60 && ai.scLap[k] !== car.lap) {
            ai.scLap[k] = car.lap;
            if (ai.forceShortcut || Math.random() < 0.45) { ai.route = k; ai.scj = 0; }
          }
        });
      }

      let tx, ty, curv;
      const sc = ai.route != null ? T.shortcuts[ai.route] : null;
      if (sc) {
        let bj = ai.scj, bd = Infinity;
        for (let k = ai.scj; k < Math.min(sc.N, ai.scj + 40); k++) {
          const d = (car.x - sc.s[k].x) ** 2 + (car.y - sc.s[k].y) ** 2;
          if (d < bd) { bd = d; bj = k; }
        }
        ai.scj = bj;
        if (bj + look >= sc.N - 2) ai.route = null;
      }
      if (ai.route != null) {
        const t = sc.s[ai.scj + look];
        tx = t.x; ty = t.y;
        const near = sc.s[Math.min(sc.N - 1, ai.scj + 2)];
        const far = sc.s[Math.min(sc.N - 1, ai.scj + look + Math.floor(240 / T.step))];
        curv = Math.abs(RG.wrapAngle(Math.atan2(far.ty, far.tx) - Math.atan2(near.ty, near.tx)));
      } else {
        const s = T.s[(car.idx + look) % N];
        tx = s.x - s.ty * latT; ty = s.y + s.tx * latT;
        // slow down for corners ahead
        const far = T.s[(car.idx + look + Math.floor(240 / T.step)) % N];
        const near = T.s[(car.idx + 2) % N];
        curv = Math.abs(RG.wrapAngle(Math.atan2(far.ty, far.tx) - Math.atan2(near.ty, near.tx)));
      }
      const desired = Math.atan2(ty - car.y, tx - car.x);
      const diff = RG.wrapAngle(desired - car.angle);
      car.steer = RG.clamp(diff * 2.6, -1, 1);
      let skill = ai.skill;
      const p = this.player;
      if (!this.demo && !car.isPlayer && !p.finished && this.state === 'racing') {
        const delta = (car.progress - p.progress) / N; // laps ahead of the player
        skill *= 1 - RG.clamp(delta * 2, -0.6, 1) * this.def.rubber * 0.5;
      }
      if (car.isPlayer) skill = 0.8; // autopilot after finishing / demo
      car.skillNow = RG.clamp(skill, 0.3, 1.03);
      const top = this.carTopSpeed(car);
      const target = top * (1 - RG.clamp(curv * 0.42, 0, 0.5));

      car.throttle = car.speed < target ? 1 : 0;
      car.brake = car.speed > target * 1.12 ? 0.4 : 0;

      // get unstuck (e.g. after a crash)
      if (this.state === 'racing') {
        if (ai.reverse > 0) {
          ai.reverse -= dt;
          car.throttle = 0; car.brake = 1; car.steer = -car.steer;
        } else if (Math.abs(car.speed) < 30) {
          ai.stuck += dt;
          if (ai.stuck > 1.3) { ai.stuck = 0; ai.reverse = 0.7; }
        } else ai.stuck = 0;
      }
    }

    carTopSpeed(car) {
      if (car.isPlayer && !car.finished && !this.demo) return car.stats.maxSpeed;
      return AI_BASE_SPEED * (1 + (car.veh.speed - 3) * 0.03) * car.skillNow;
    }

    physics(car, dt) {
      const st = car.stats, th = this.theme;
      let throttle = car.throttle, brake = car.brake, steer = car.steer;
      if (this.state === 'countdown') { throttle = 0; brake = 0; steer = 0; }
      car.boostCd -= dt; car.oilCd -= dt;
      if (car.splash > 0) {
        car.splash -= dt;
        if (car.splash <= 0) this.respawn(car);
        return;
      }
      if (car.air > 0) {
        // flying over the water: no steering, keep going straight
        car.air -= dt;
        car.x += car.vx * dt; car.y += car.vy * dt;
        if (car.air <= 0 && car.isPlayer) RG.audio.bump();
        return;
      }

      let maxS = this.carTopSpeed(car);
      let acc = st.accel * (car.isPlayer ? 1 : 0.75 + 0.25 * car.skillNow);
      if (car.onSc) maxS *= 0.92;
      if (car.inBush > 0) { car.inBush -= dt; maxS *= 0.72; }
      if (car.offroad) maxS *= RG.clamp(th.offroad + st.offroad * 0.09, 0, 0.9);
      if (car.boost > 0) { car.boost -= dt; maxS *= 1.4; acc *= 2; }
      if (car.spin > 0) {
        car.spin -= dt;
        throttle *= 0.15; steer = 0;
        car.angle += car.spinDir * 11 * dt * Math.min(1, car.spin * 1.6);
      }

      // steering works even when standing still (turn on the spot),
      // so you can steer without holding GO or STOP
      let fwd0 = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
      const sf = RG.clamp(0.65 + Math.abs(fwd0) / 450, 0.65, 1);
      car.angle += steer * st.turn * sf * dt * (fwd0 < -5 ? -1 : 1);

      const ca = Math.cos(car.angle), sa = Math.sin(car.angle);
      let fwd = car.vx * ca + car.vy * sa;
      let lat = -car.vx * sa + car.vy * ca;

      if (throttle > 0 && fwd < maxS) fwd = Math.min(maxS, fwd + acc * throttle * dt);
      if (brake > 0) {
        if (fwd > 0) fwd = Math.max(0, fwd - 950 * brake * dt);
        else if (fwd > -maxS * 0.35) fwd -= acc * 0.7 * brake * dt;
      }
      if (fwd > maxS) fwd = Math.max(maxS, fwd - 650 * dt);
      if (throttle === 0 && brake === 0) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 110 * dt);

      const grip = st.grip * th.grip * (car.spin > 0 ? 0.12 : 1);
      lat *= Math.exp(-grip * dt);

      car.vx = ca * fwd - sa * lat;
      car.vy = sa * fwd + ca * lat;
      // loops: keep an even, calm speed all the way round (and never too slow
      // to get over the top). The 3D loop is longer than the road under it, so
      // the car moves slower here in 2D to look like a steady speed in 3D.
      const lp = this.T.special[car.idx] === 3 ? this.T.loopAt(car) : null;
      if (lp) {
        if (!car.inLoop) { car.inLoop = true; car.loopV = RG.clamp(Math.abs(fwd), 360, 520); }
        const want = car.loopV / lp.ratio;
        const add = want - fwd;
        car.vx += ca * add; car.vy += sa * add; fwd = want;
      } else car.inLoop = false;
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      car.speed = fwd;

      // dust / flames
      if (car.offroad && Math.abs(fwd) > 120 && Math.random() < 0.35) {
        this.spawn(car.x - ca * 25, car.y - sa * 25, th.dust, 0.5, 6 + Math.random() * 5, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
      }
      if (car.boost > 0 && Math.random() < 0.6) {
        this.spawn(car.x - ca * 32, car.y - sa * 32, Math.random() < 0.5 ? '#ffd23f' : '#ff7a1f', 0.35, 7, -ca * 120 + (Math.random() - 0.5) * 50, -sa * 120 + (Math.random() - 0.5) * 50);
      }
    }

    collide() {
      const cs = this.cars;
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) {
          const a = cs[i], b = cs[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const R = CAR_R * 2;
          if (d2 >= R * R || d2 === 0) continue;
          if (a.air > 0 || b.air > 0 || a.splash > 0 || b.splash > 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          const push = (R - d) / 2;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) {
            const jimp = -(1 + 0.3) * rv / 2;
            a.vx -= jimp * nx; a.vy -= jimp * ny;
            b.vx += jimp * nx; b.vy += jimp * ny;
            if ((a.isPlayer || b.isPlayer) && rv < -90) RG.audio.bump();
          }
        }
      }
    }

    trackPos(car) {
      const T = this.T, N = T.N, s = T.s;
      // is the car on (or near) a shortcut?
      let onSc = null, scJ = 0, nearSc = false;
      for (const sc of T.shortcuts) {
        const m = sc.width / 2 + 170, bb = sc.bbox;
        if (car.x < bb.minX - m || car.x > bb.maxX + m || car.y < bb.minY - m || car.y > bb.maxY + m) continue;
        let bj = 0, b2 = Infinity;
        for (let k = 0; k < sc.N; k += 2) {
          const d = (car.x - sc.s[k].x) ** 2 + (car.y - sc.s[k].y) ** 2;
          if (d < b2) { b2 = d; bj = k; }
        }
        const d = Math.sqrt(b2);
        if (d < sc.width / 2 + 160) nearSc = true;
        if (d < sc.width / 2 + 6 && !onSc) { onSc = sc; scJ = bj; }
      }
      let best = car.idx, bd = Infinity;
      for (let k = -24; k <= 24; k++) {
        const i = (car.idx + k + N) % N;
        const dx = car.x - s[i].x, dy = car.y - s[i].y;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      let p = s[best];
      let lat = (car.x - p.x) * -p.ty + (car.y - p.y) * p.tx;
      const onMain = Math.abs(lat) <= T.width / 2 + 4;
      car.onSc = !!onSc && !onMain;
      if (car.onSc) {
        // on a shortcut: map how far along it we are onto the main road
        const f = scJ / (onSc.N - 1);
        best = Math.round(onSc.a + f * ((onSc.b - onSc.a + N) % N)) % N;
      }
      const old = car.idx;
      car.idx = best;
      if (old > N * 0.75 && best < N * 0.25) car.lap++;
      else if (old < N * 0.25 && best > N * 0.75) car.lap--;
      // walls in the tunnel, loops and wall-rides
      if (T.special[best] && !(car.air > 0)) {
        const lim = T.width / 2 - 22;
        if (Math.abs(lat) > lim) {
          const sg = Math.sign(lat), over = Math.abs(lat) - lim;
          car.x -= -p.ty * over * sg; car.y -= p.tx * over * sg;
          const vn = car.vx * -p.ty + car.vy * p.tx;
          if (vn * sg > 0) { car.vx -= -p.ty * vn * 1.3; car.vy -= p.tx * vn * 1.3; }
          lat = lim * sg;
        }
      }
      // soft invisible wall so nobody gets lost far away
      const wall = T.width / 2 + 160;
      if (!nearSc && Math.abs(lat) > wall) {
        const over = Math.min(Math.abs(lat) - wall, 12), sg = Math.sign(lat);
        car.x -= -p.ty * over * sg; car.y -= p.tx * over * sg;
        const vn = car.vx * -p.ty + car.vy * p.tx;
        if (vn * sg > 0) { car.vx -= -p.ty * vn * 1.3; car.vy -= p.tx * vn * 1.3; }
        lat = wall * sg;
      }
      car.latDist = lat;
      car.offroad = !onMain && !onSc && !(car.air > 0);
      car.progress = car.lap * N + best;
    }

    items(car) {
      if (car.air > 0 || car.splash > 0) return;
      const T = this.T;
      // ramp: launch over the water
      for (const j of T.jumps) {
        const d = (j.gs - car.idx + T.N) % T.N;
        if (d <= 4 && Math.abs(car.latDist) < T.width / 2 + 10) {
          const fwd = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
          if (fwd > 20) { this.launch(car, j); return; }
        }
      }
      // driving through a hedge: slower, leaves fly, lobsters run
      for (const h of T.hedges) {
        const dx = car.x - h.x, dy = car.y - h.y;
        if (dx * dx + dy * dy < (h.r + 14) * (h.r + 14)) {
          if (!(car.inBush > 0) && car.isPlayer) RG.audio.rustle();
          car.inBush = 0.25;
          if (Math.random() < 0.5) {
            this.spawn(h.x + (Math.random() - 0.5) * 40, h.y + (Math.random() - 0.5) * 40, Math.random() < 0.5 ? '#3c9a43' : '#6ccf6c', 0.7, 5, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 160);
          }
        }
      }
      // fell in the water?
      if (T.inJumpWater(car.x, car.y) || (car.offroad && T.sea.length && T.inSea(car.x, car.y))) {
        this.doSplash(car);
        return;
      }
      for (const b of this.T.boosts) {
        const dx = car.x - b.x, dy = car.y - b.y;
        if (dx * dx + dy * dy < 46 * 46 && car.boostCd <= 0) {
          car.boost = 1.3; car.boostCd = 0.6;
          const ca = Math.cos(car.angle), sa = Math.sin(car.angle);
          car.vx += ca * 105; car.vy += sa * 105;
          if (car.isPlayer) RG.audio.boost();
          if (this.tut) this.tut.boosted = true;
        }
      }
      for (const o of this.T.oil) {
        const dx = car.x - o.x, dy = car.y - o.y;
        if (dx * dx + dy * dy < 40 * 40 && car.oilCd <= 0 && car.spin <= 0) {
          car.spin = 0.85; car.oilCd = 1.6;
          car.spinDir = Math.random() < 0.5 ? -1 : 1;
          if (car.isPlayer) RG.audio.spin();
          for (let i = 0; i < 8; i++) this.spawn(car.x, car.y, '#2a2a3a', 0.6, 6, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140);
        }
      }
    }

    updateLobsters(dt) {
      for (const L of this.lobsters) {
        L.claw += dt * (L.state === 'run' ? 14 : 4);
        let near = null, nd = 170 * 170;
        for (const c of this.cars) {
          const d = (c.x - L.x) ** 2 + (c.y - L.y) ** 2;
          if (d < nd) { nd = d; near = c; }
        }
        if (near && L.state !== 'run') {
          L.state = 'run'; L.t = 1.4 + Math.random() * 1.4;
          L.a = Math.atan2(L.y - near.y, L.x - near.x) + (Math.random() - 0.5) * 1.6;
          if (near.isPlayer && Math.random() < 0.3) RG.audio.snip();
        }
        L.t -= dt;
        if (L.state === 'run') {
          L.x += Math.cos(L.a) * 170 * dt; L.y += Math.sin(L.a) * 170 * dt;
          L.a += (Math.random() - 0.5) * 6 * dt;
          if (L.t <= 0) L.state = 'back';
        } else if (L.state === 'back') {
          const dx = L.hx - L.x, dy = L.hy - L.y, d = Math.hypot(dx, dy);
          L.a = Math.atan2(dy, dx);
          if (d < 6) { L.state = 'home'; L.t = 1 + Math.random() * 3; }
          else { L.x += dx / d * 60 * dt; L.y += dy / d * 60 * dt; }
        } else {
          // at home: little wander (peeking out of the bush / strolling on the beach)
          if (L.t <= 0) { L.t = 1.5 + Math.random() * 3; L.a = Math.random() * 6.28; L.walk = 0.6 + Math.random(); }
          if (L.walk > 0) {
            L.walk -= dt;
            const sp = L.beach ? 40 : 18;
            L.x += Math.cos(L.a) * sp * dt; L.y += Math.sin(L.a) * sp * dt;
            const dx = L.x - L.hx, dy = L.y - L.hy, lim = L.beach ? 120 : 26;
            if (dx * dx + dy * dy > lim * lim) L.a = Math.atan2(-dy, -dx);
          }
        }
      }
    }

    launch(car, j) {
      const T = this.T, s = T.s[j.gs];
      // the ramp straightens the car out so it always lands on the road
      let hx = Math.cos(car.angle) * 0.3 + s.tx * 0.7, hy = Math.sin(car.angle) * 0.3 + s.ty * 0.7;
      const l = Math.hypot(hx, hy) || 1; hx /= l; hy /= l;
      const v = Math.max(car.speed, 340);
      const cosT = Math.max(0.6, hx * s.tx + hy * s.ty);
      car.angle = Math.atan2(hy, hx);
      car.vx = hx * v; car.vy = hy * v; car.speed = v;
      car.air = car.airMax = (j.gapLen / cosT + 170) / v;
      car.spin = 0;
      if (car.isPlayer) RG.audio.jump();
    }

    doSplash(car) {
      const T = this.T;
      car.splash = 1.1;
      let idx = car.idx;
      for (const j of T.jumps) if (T.inJumpWater(car.x, car.y)) idx = (j.rampStart - 30 + T.N) % T.N;
      car.splashIdx = idx;
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 180;
        this.spawn(car.x, car.y, i % 3 ? '#ffffff' : '#7cc8ff', 0.8, 6 + Math.random() * 6, Math.cos(a) * sp, Math.sin(a) * sp);
      }
      car.vx = car.vy = 0; car.speed = 0;
      if (car.isPlayer) {
        RG.audio.splash();
        this.msg = { text: 'Plask!', t: 1.4 };
        this.say(RG.SAY.splash);
      }
    }

    respawn(car) {
      const T = this.T, idx = car.splashIdx, s = T.s[idx];
      car.x = s.x; car.y = s.y; car.angle = Math.atan2(s.ty, s.tx);
      car.vx = car.vy = 0; car.speed = 0; car.spin = 0; car.boost = 0;
      car.idx = idx;
      car.ai.stuck = 0; car.ai.reverse = 0;
    }

    checkLap(car) {
      if (car.lap > car.maxLap) {
        car.maxLap = car.lap;
        if (car.isPlayer && !car.finished && car.lap > 1 && car.lap <= this.laps) {
          RG.audio.lap();
          this.msg = { text: car.lap === this.laps ? 'Siste runde!' : 'Runde ' + car.lap, t: 2 };
          this.say(car.lap === this.laps ? RG.SAY.lastLap : RG.SAY.lap(car.lap));
        }
      }
      if (!car.finished && car.lap > this.laps) {
        car.finished = true;
        car.finishTime = this.time;
        this.finishOrder.push(car);
        if (car.isPlayer) {
          const place = this.finishOrder.length;
          RG.audio.fanfare(place <= 3);
          this.msg = { text: 'MÅL!', t: 3.5, big: true };
          this.say(RG.SAY.finish);
          this.hint = null;
          this.confetti();
        }
      }
    }

    computePlaces() {
      const sorted = this.cars.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.progress - a.progress;
      });
      sorted.forEach((c, i) => { c.place = i + 1; });
      this.sorted = sorted;
    }

    wrongWay(dt) {
      const p = this.player;
      if (this.state !== 'racing' || p.finished || p.spin > 0 || p.onSc || p.air > 0 || p.splash > 0) { this.wrongT = 0; return; }
      const s = this.T.s[p.idx];
      const dot = p.vx * s.tx + p.vy * s.ty;
      const face = Math.cos(p.angle) * s.tx + Math.sin(p.angle) * s.ty;
      const was = this.wrongT;
      if (dot < -40 && face < -0.3) this.wrongT += dt; else this.wrongT = Math.max(0, this.wrongT - dt * 2);
      if (was <= 0.7 && this.wrongT > 0.7) this.say(RG.SAY.wrongWay, 8); // "Feil vei! Snu!" appears on screen
    }

    // Says something out loud, but only in the race being played (not the demo behind the menus or
    // races the tests simulate). again: seconds before the same sentence may be said again.
    say(text, again) {
      if (this.demo || !text || !RG.Voice || !RG.game || RG.game.race !== this) return;
      const saidAt = this.saidAt || (this.saidAt = {});
      if (again && saidAt[text] != null && this.time - saidAt[text] < again) return;
      saidAt[text] = this.time;
      RG.Voice.say(text);
    }

    tutorial(dt) {
      const t = this.tut, p = this.player;
      const auto = this.opts.settings && this.opts.settings.autoGas;
      if (this.state === 'countdown') { this.hint = { text: 'Gjør deg klar! Grønn KJØR kjører. Rød STOPP bremser.', hl: null }; return; }
      if (p.finished) { this.hint = null; return; }
      if (t.stage === 0) {
        if (p.throttle > 0) t.gasTime += dt;
        this.hint = auto ? { text: 'Bilen kjører av seg selv. Du bare styrer!', hl: 'steer' }
                         : { text: 'Hold inne den grønne KJØR-knappen!', hl: 'gas' };
        if (t.gasTime > 1 || (auto && this.time > 2.5)) t.stage = 1;
      } else if (t.stage === 1) {
        if (Math.abs(p.steer) > 0.5) t.steerTime += dt;
        this.hint = { text: 'Trykk på pilene for å svinge!', hl: 'steer' };
        if (t.steerTime > 1.2) { t.stage = 2; t.t = 0; }
      } else if (t.stage === 2) {
        t.t += dt;
        this.hint = { text: 'Supert! Kjør over de gule pilene, så går det fort!', hl: null };
        if (t.t > 4 || t.boosted) { t.stage = 3; t.t = 0; }
      } else {
        if (p.offroad && this.time - t.offShown > 9) { t.offShown = this.time; t.offT = 3; }
        if (t.offT > 0) { t.offT -= dt; this.hint = { text: 'Hold deg på veien. I gresset går det sakte!', hl: 'steer' }; return; }
        if (Math.abs(p.speed) < 25) t.stuckT += dt; else t.stuckT = 0;
        if (t.stuckT > 2) { this.hint = { text: 'Står du fast? Hold inne røde STOPP for å rygge.', hl: 'brake' }; return; }
        this.hint = null;
      }
    }

    results() {
      const p = this.player;
      const place = p.place;
      return {
        trackIndex: this.ti,
        place,
        time: p.finishTime,
        stars: place <= 3 ? 4 - place : 0,
        order: this.sorted.map((c) => ({ name: c.name, charId: c.ch.id, vehicle: c.veh.id, color: c.color, isPlayer: c.isPlayer, time: c.finished ? c.finishTime : null })),
      };
    }

    // ------------------------------------------------------------ effects
    spawn(x, y, color, life, size, vx, vy) {
      if (this.particles.length > 260) return;
      this.particles.push({ x, y, vx: vx || 0, vy: vy || 0, life, max: life, color, size });
    }
    confetti() {
      const p = this.player;
      const cols = ['#ff4d6d', '#ffd23f', '#3fa9f5', '#4fb83f', '#b48cf0', '#ffffff'];
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 320;
        this.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 2.2, max: 2.2, color: cols[i % cols.length], size: 5 + Math.random() * 5, confetti: true, rot: Math.random() * 6 });
      }
    }
    updateParticles(dt) {
      const ps = this.particles;
      for (let i = ps.length - 1; i >= 0; i--) {
        const q = ps[i];
        q.life -= dt;
        if (q.life <= 0) { ps.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt;
        if (q.confetti) q.rot += dt * 8;
      }
    }

    updateCamera(dt) {
      const p = this.player;
      const c = this.cam;
      const heading = p.spin > 0 ? Math.atan2(p.vy, p.vx) : p.angle;
      if (p.spin <= 0 || Math.hypot(p.vx, p.vy) > 60) c.heading += RG.wrapAngle(heading - c.heading) * Math.min(1, dt * 3.2);
      const look = 50 + Math.max(0, p.speed) * 0.12;
      const tx = p.x + Math.cos(c.heading) * look, ty = p.y + Math.sin(c.heading) * look;
      const k = Math.min(1, dt * 7);
      c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
      const sp = RG.clamp(Math.abs(p.speed) / p.stats.maxSpeed, 0, 1.4);
      c.zoomMul += ((1 - 0.16 * sp) - c.zoomMul) * Math.min(1, dt * 2);
    }

    // ------------------------------------------------------------ render
    render(ctx, w, h, layout) {
      const T = this.T, th = this.theme, c = this.cam;
      if (!this.pattern) this.pattern = RG.makeGroundPattern(ctx, th, 11 + this.ti);
      const z = RG.clamp(Math.sqrt(w * h) / 800, 0.55, 1.25) * c.zoomMul * (this.demo ? 0.85 : 1);

      ctx.fillStyle = th.ground;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h * 0.66);
      ctx.scale(z, z);
      ctx.rotate(-c.heading - Math.PI / 2);
      ctx.translate(-c.x, -c.y);
      const R = Math.hypot(w, h) / z * 0.75 + 60;

      ctx.fillStyle = this.pattern;
      ctx.fillRect(c.x - R, c.y - R, R * 2, R * 2);
      if ((T.sea.length || T.jumps.length) && !this.waterPattern) this.waterPattern = RG.makeWaterPattern(ctx);
      this.drawSea(ctx, c, R);

      // decorations that lie flat (ponds, lava, flowers) and others
      for (const d of T.decos) {
        const dx = d.x - c.x, dy = d.y - c.y;
        if (dx * dx + dy * dy > (R + 150) * (R + 150)) continue;
        const sp = RG.decoSprite(d.type, d.v);
        ctx.drawImage(sp.canvas, d.x - sp.world / 2, d.y - sp.world / 2, sp.world, sp.world);
      }

      // road
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = T.width + 44;
      ctx.stroke(T.path);
      ctx.strokeStyle = th.roadEdge; ctx.lineWidth = T.width + 28;
      ctx.stroke(T.path);
      ctx.setLineDash([34, 34]);
      ctx.lineCap = 'butt';
      ctx.strokeStyle = th.curb;
      ctx.stroke(T.path);
      ctx.setLineDash([]);
      this.drawShortcuts(ctx);
      ctx.lineCap = 'butt';
      ctx.strokeStyle = th.road; ctx.lineWidth = T.width;
      ctx.stroke(T.path);
      ctx.setLineDash([40, 50]);
      ctx.strokeStyle = th.line; ctx.lineWidth = 5;
      ctx.stroke(T.path);
      ctx.setLineDash([]);

      this.drawTunnelFloor(ctx);
      this.drawJumps(ctx);
      this.drawStartLine(ctx);
      this.drawItems(ctx);
      // hedges hiding the shortcuts, and lobsters
      for (const hd of T.hedges) {
        const sp = RG.decoSprite('bush', 1);
        const sz = sp.world * hd.r / 24;
        ctx.drawImage(sp.canvas, hd.x - sz / 2, hd.y - sz / 2, sz, sz);
      }
      if (!this.lobsterCanvas) {
        this.lobsterCanvas = [false, true].map((open) => {
          const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48;
          const g = cv.getContext('2d'); g.translate(32, 28); g.scale(0.5, 0.5); RG.drawLobsterSide(g, open);
          return cv;
        });
      }
      for (const L of this.lobsters) {
        if ((L.x - c.x) ** 2 + (L.y - c.y) ** 2 > R * R) continue;
        ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(c.heading + Math.PI / 2);
        if (Math.cos(L.a - c.heading) < 0) ctx.scale(-1, 1);
        ctx.drawImage(this.lobsterCanvas[Math.sin(L.claw) > 0 ? 1 : 0], -32, -30, 64, 48);
        ctx.restore();
      }

      // cars: shadows first, then bodies (flying cars are drawn later, on top)
      const ground = this.cars.filter((car) => !(car.air > 0));
      for (const car of ground) {
        if (car.splash > 0) continue;
        const d = car.dims;
        ctx.save(); ctx.translate(car.x + 5, car.y + 7); ctx.rotate(car.angle);
        ctx.beginPath(); ctx.ellipse(0, 0, d.L / 2 + 4, d.W / 2 + 3, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
        ctx.restore();
      }
      const order = ground.sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
      for (const car of order) {
        ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
        if (car.splash > 0) {
          const k = car.splash / 1.1;
          ctx.globalAlpha = k; ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k);
        }
        RG.drawVehicle(ctx, car.veh.id, car.color, car.ch.id);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      this.drawTunnelGlass(ctx);
      for (const car of this.cars) {
        if (!(car.air > 0)) continue;
        const h = Math.sin(Math.PI * RG.clamp(1 - car.air / car.airMax, 0, 1));
        const d = car.dims;
        ctx.save(); ctx.translate(car.x + 5 + 60 * h, car.y + 7 + 80 * h); ctx.rotate(car.angle);
        ctx.beginPath(); ctx.ellipse(0, 0, d.L / 2 + 4 - 6 * h, d.W / 2 + 3 - 4 * h, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,' + (0.22 - 0.1 * h) + ')'; ctx.fill();
        ctx.restore();
        ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
        const sc = 1 + 0.75 * h;
        ctx.scale(sc, sc);
        RG.drawVehicle(ctx, car.veh.id, car.color, car.ch.id);
        ctx.restore();
      }

      for (const q of this.particles) {
        ctx.globalAlpha = RG.clamp(q.life / q.max, 0, 1);
        ctx.fillStyle = q.color;
        if (q.confetti) {
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillRect(-q.size / 2, -q.size / 4, q.size, q.size / 2); ctx.restore();
        } else {
          ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1.4 - q.life / q.max * 0.6), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // name tags above opponents
      if (!this.demo) {
        for (const car of this.cars) {
          if (car.isPlayer) continue;
          const dx = car.x - this.player.x, dy = car.y - this.player.y;
          if (dx * dx + dy * dy > 700 * 700) continue;
          ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(c.heading + Math.PI / 2);
          ctx.font = 'bold 20px ' + RG.FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeText(car.name, 0, -44);
          ctx.fillStyle = '#fff'; ctx.fillText(car.name, 0, -44);
          ctx.restore();
        }
      }
      ctx.restore();

      if (!this.demo) this.drawHud(ctx, w, h, layout);
    }

    // Sea with waves, surf and fish.
    drawSea(ctx, c, R) {
      const T = this.T;
      if (!T.sea.length) return;
      ctx.save();
      ctx.lineJoin = 'round';
      for (const w of T.sea) {
        ctx.fillStyle = this.waterPattern; ctx.fill(w.path);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 46; ctx.stroke(w.path);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 10; ctx.stroke(w.path);
      }
      const t = performance.now() / 1000;
      for (const f of T.fish) {
        const a = f.ph + t * f.sp;
        const x = f.x + Math.cos(a) * f.r, y = f.y + Math.sin(a) * f.r;
        if ((x - c.x) ** 2 + (y - c.y) ** 2 > R * R) continue;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + (f.sp > 0 ? Math.PI / 2 : -Math.PI / 2));
        RG.drawFish(ctx, f.size, f.c);
        ctx.restore();
      }
      ctx.restore();
    }

    // Light glass walls along the tunnel road (drawn under the cars).
    drawTunnelFloor(ctx) {
      const T = this.T, th = this.theme;
      if (!T.tunnelRuns.length) return;
      ctx.save();
      ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      for (const run of T.tunnelRuns) {
        ctx.strokeStyle = '#3d6f99'; ctx.lineWidth = T.width + 44; ctx.stroke(run.path);
        ctx.strokeStyle = '#c9ecff'; ctx.lineWidth = T.width + 26; ctx.stroke(run.path);
        ctx.strokeStyle = th.road; ctx.lineWidth = T.width; ctx.stroke(run.path);
        ctx.setLineDash([40, 50]); ctx.strokeStyle = th.line; ctx.lineWidth = 5; ctx.stroke(run.path);
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Glass roof over the tunnel (drawn over the cars, see-through).
    drawTunnelGlass(ctx) {
      const T = this.T;
      if (!T.tunnelRuns.length) return;
      const W = T.width;
      ctx.save();
      ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      for (const run of T.tunnelRuns) {
        ctx.strokeStyle = 'rgba(150,215,255,0.28)'; ctx.lineWidth = W + 44; ctx.stroke(run.path);
        for (let k = run.start + 6; k < run.end - 6; k += 16) {
          const p = T.s[k];
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
          ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(-3, -(W / 2 + 22), 6, W + 44);
          ctx.restore();
        }
        for (const k of [run.start, run.end]) {
          const p = T.s[k];
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
          RG.fillRR(ctx, -20, -(W / 2 + 44), 40, W + 88, 10, '#7d8b99', '#4c5865', 4);
          ctx.fillStyle = '#4c5865';
          for (let y = -(W / 2 + 30); y < W / 2 + 30; y += 26) ctx.fillRect(-20, y, 40, 3);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // Water channel across the road, with a wooden ramp in front of it.
    drawJumps(ctx) {
      const T = this.T, W = T.width;
      for (const j of T.jumps) {
        ctx.save();
        ctx.fillStyle = this.waterPattern; ctx.fill(j.path);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 14; ctx.stroke(j.path);
        // ramp
        const p0 = T.s[j.rampStart], p1 = T.s[j.gs];
        const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        ctx.translate(p0.x, p0.y); ctx.rotate(Math.atan2(p1.y - p0.y, p1.x - p0.x));
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, '#9a5f33'); g.addColorStop(1, '#e8ad6a');
        RG.fillRR(ctx, 0, -(W / 2 - 4), len + 6, W - 8, 6, g, '#6b3f1f', 4);
        ctx.strokeStyle = 'rgba(90,50,20,0.45)'; ctx.lineWidth = 3;
        for (let x = 16; x < len; x += 18) { ctx.beginPath(); ctx.moveTo(x, -(W / 2 - 6)); ctx.lineTo(x, W / 2 - 6); ctx.stroke(); }
        const q = 18;
        for (let y = -(W / 2 - 4), i = 0; y < W / 2 - 4; y += q, i++) {
          ctx.fillStyle = i % 2 ? '#222' : '#ffd23f';
          ctx.fillRect(len - 6, y, 12, Math.min(q, W / 2 - 4 - y));
        }
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(len * 0.75, 0); ctx.lineTo(len * 0.35, -30); ctx.lineTo(len * 0.35, 30); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    // Shortcuts are narrow dirt roads, drawn under the main asphalt.
    drawShortcuts(ctx) {
      const T = this.T;
      if (!T.shortcuts.length) return;
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const sc of T.shortcuts) {
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = sc.width + 34; ctx.stroke(sc.path);
        ctx.strokeStyle = '#8a6338'; ctx.lineWidth = sc.width + 14; ctx.stroke(sc.path);
        ctx.strokeStyle = '#c99d63'; ctx.lineWidth = sc.width; ctx.stroke(sc.path);
        ctx.setLineDash([22, 26]); ctx.strokeStyle = 'rgba(120,85,45,0.45)'; ctx.lineWidth = 7;
        ctx.stroke(sc.path);
        ctx.setLineDash([]);
        // "SHORTCUT" painted on the ground just after the turn-off
        const k = Math.min(sc.N - 1, Math.ceil((T.width / 2 + 90) / T.step));
        const q = sc.s[k];
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.ty, q.tx) + Math.PI / 2);
        ctx.font = 'bold 26px ' + RG.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.strokeText('SNARVEI', 0, 0);
        ctx.fillStyle = '#fff6d8'; ctx.fillText('SNARVEI', 0, 0);
        ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(-18, -24); ctx.lineTo(18, -24); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    drawStartLine(ctx) {
      const T = this.T, s = T.s[0];
      const a = Math.atan2(s.ty, s.tx);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
      const W = T.width, n = 10, q = W / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff';
          ctx.fillRect(-q + j * q, -W / 2 + i * q, q, q);
        }
      }
      ctx.restore();
    }

    drawItems(ctx) {
      const t = performance.now() / 1000;
      for (const b of this.T.boosts) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
        RG.fillRR(ctx, -40, -34, 80, 68, 12, '#ffb703', '#fff', 4);
        for (let i = 0; i < 3; i++) {
          const ph = (t * 2.2 + i / 3) % 1;
          ctx.globalAlpha = 0.45 + 0.55 * Math.sin(ph * Math.PI);
          const x = -26 + i * 20;
          ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x + 16, 0); ctx.lineTo(x, 20); ctx.lineTo(x + 7, 0); ctx.closePath();
          ctx.fillStyle = '#fff'; ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      for (const o of this.T.oil) {
        ctx.save(); ctx.translate(o.x, o.y);
        ctx.fillStyle = '#1f1f2b';
        ctx.beginPath(); ctx.ellipse(0, 0, 38, 28, o.seed, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(18, 10, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-20, -8, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(160,120,255,0.35)';
        ctx.beginPath(); ctx.ellipse(-6, -6, 14, 6, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(120,255,220,0.25)';
        ctx.beginPath(); ctx.ellipse(10, 6, 10, 4, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // ------------------------------------------------------------ HUD
    drawHud(ctx, w, h, L) {
      const p = this.player;
      const u = RG.clamp(Math.min(w, h) / 480, 0.75, 1.5);
      const safe = RG.safe;
      const F = RG.FONT;
      ctx.textBaseline = 'middle';

      // pause button
      const pb = L.pause;
      ctx.beginPath(); ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(pb.x - pb.r * 0.32, pb.y - pb.r * 0.4, pb.r * 0.22, pb.r * 0.8);
      ctx.fillRect(pb.x + pb.r * 0.1, pb.y - pb.r * 0.4, pb.r * 0.22, pb.r * 0.8);

      // position + lap + time
      const x0 = pb.x + pb.r + 12 * u;
      const y0 = pb.y;
      const lapNow = RG.clamp(p.lap, 1, this.laps);
      ctx.textAlign = 'left';
      this.outlined(ctx, RG.ordinal(p.place), x0, y0, 'bold ' + Math.round(40 * u) + 'px ' + F, p.place === 1 ? '#ffd23f' : '#fff');
      ctx.font = 'bold ' + Math.round(40 * u) + 'px ' + F;
      const pw = ctx.measureText(RG.ordinal(p.place)).width;
      this.outlined(ctx, 'av ' + this.cars.length, x0 + pw + 6 * u, y0 + 6 * u, 'bold ' + Math.round(17 * u) + 'px ' + F, '#fff');
      this.outlined(ctx, 'Runde ' + lapNow + '/' + this.laps, x0, y0 + 34 * u, 'bold ' + Math.round(20 * u) + 'px ' + F, '#fff');
      this.outlined(ctx, RG.formatTime(p.finished ? p.finishTime : this.time), x0, y0 + 58 * u, 'bold ' + Math.round(16 * u) + 'px ' + F, '#fff');

      this.drawMinimap(ctx, w, h, u, safe);

      // countdown / GO / messages
      ctx.textAlign = 'center';
      if (this.state === 'countdown') {
        const n = Math.ceil(this.count);
        if (n <= 3) {
          const f = this.count - Math.floor(this.count);
          const sc = 1 + f * 0.5;
          this.outlined(ctx, String(n), w / 2, h * 0.38, 'bold ' + Math.round(110 * u * sc) + 'px ' + F, ['#4fb83f', '#ffd23f', '#ff4d4d'][n - 1] || '#fff', 10);
        }
      } else if (this.goTimer > 0) {
        this.outlined(ctx, 'KJØR!', w / 2, h * 0.38, 'bold ' + Math.round(120 * u) + 'px ' + F, '#4fb83f', 10);
      }
      if (this.msg) {
        const big = this.msg.big;
        this.outlined(ctx, this.msg.text, w / 2, h * (big ? 0.36 : 0.3), 'bold ' + Math.round((big ? 84 : 44) * u) + 'px ' + F, big ? '#ffd23f' : '#fff', 8);
      }
      if (this.wrongT > 0.7) {
        const blink = Math.floor(performance.now() / 300) % 2;
        if (blink) this.outlined(ctx, 'Feil vei! Snu!', w / 2, h * 0.45, 'bold ' + Math.round(34 * u) + 'px ' + F, '#ff4d4d', 7);
      }

      // tutorial hint bubble
      if (this.hint) {
        ctx.font = 'bold ' + Math.round(21 * u) + 'px ' + F;
        const tw = Math.min(ctx.measureText(this.hint.text).width, w - 40);
        const bw = tw + 36 * u, bh = 50 * u;
        const bx = w / 2 - bw / 2, by = Math.max(safe.top + 10, 10) + 92 * u;
        RG.fillRR(ctx, bx, by, bw, bh, bh / 2, 'rgba(255,255,255,0.94)', '#2b7de9', 4);
        ctx.fillStyle = '#1d2b4a';
        ctx.fillText(this.hint.text, w / 2, by + bh / 2, w - 50);
      }

      this.drawControls(ctx, L, u);
    }

    outlined(ctx, text, x, y, font, color, lw) {
      ctx.font = font;
      ctx.lineJoin = 'round';
      ctx.lineWidth = lw || 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }

    drawMinimap(ctx, w, h, u, safe) {
      const T = this.T, b = T.bounds;
      const M = RG.clamp(Math.min(w, h) * 0.26, 90, 190);
      const bw = b.maxX - b.minX, bh = b.maxY - b.minY;
      const sc = M / Math.max(bw, bh);
      const ox = w - safe.right - 14 - M, oy = safe.top + 14;
      RG.fillRR(ctx, ox - 8, oy - 8, M + 16, bh * sc + 16, 14, 'rgba(0,0,0,0.3)');
      ctx.save();
      RG.rrect(ctx, ox - 8, oy - 8, M + 16, bh * sc + 16, 14);
      ctx.clip();
      ctx.translate(ox + (M - bw * sc) / 2, oy);
      ctx.scale(sc, sc);
      ctx.translate(-b.minX, -b.minY);
      ctx.lineJoin = 'round';
      for (const w of T.sea.concat(T.jumps)) { ctx.fillStyle = 'rgba(60,160,230,0.85)'; ctx.fill(w.path); }
      for (const scut of T.shortcuts) {
        ctx.strokeStyle = 'rgba(240,200,140,0.9)'; ctx.lineWidth = Math.max(scut.width * 0.5, 3 / sc);
        ctx.stroke(scut.path);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(T.width * 0.5, 4 / sc);
      ctx.stroke(T.path);
      const s0 = T.s[0];
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(s0.x, s0.y, 5 / sc, 0, Math.PI * 2); ctx.fill();
      for (const car of this.cars) {
        ctx.beginPath(); ctx.arc(car.x, car.y, (car.isPlayer ? 7 : 5) / sc, 0, Math.PI * 2);
        ctx.fillStyle = car.color; ctx.fill();
        ctx.lineWidth = (car.isPlayer ? 3 : 1.5) / sc; ctx.strokeStyle = '#fff'; ctx.stroke();
      }
      ctx.restore();
    }

    drawControls(ctx, L, u) {
      const st = RG.input.state();
      const hl = this.hint && this.hint.hl;
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
      const btn = (b, color, on, highlight, icon, label, tint) => {
        if (highlight) {
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 8 + pulse * 10, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,230,80,' + (0.5 + pulse * 0.5) + ')'; ctx.lineWidth = 7; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = on ? color : 'rgba(0,0,0,0.28)'; ctx.fill();
        if (tint && !on) { ctx.globalAlpha = 0.5; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; }
        ctx.lineWidth = 4; ctx.strokeStyle = on ? '#fff' : color; ctx.stroke();
        ctx.fillStyle = '#fff';
        icon(b);
        if (label) {
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = 'bold ' + Math.round(b.r * 0.42) + 'px ' + RG.FONT;
          ctx.fillText(label, b.x, b.y + b.r * 0.02);
        }
      };
      const arrow = (dir) => (b) => {
        const r = b.r * 0.42;
        ctx.beginPath();
        ctx.moveTo(b.x + dir * r, b.y);
        ctx.lineTo(b.x - dir * r * 0.6, b.y - r);
        ctx.lineTo(b.x - dir * r * 0.6, b.y + r);
        ctx.closePath(); ctx.fill();
      };
      const none = () => {};
      const auto = this.opts.settings && this.opts.settings.autoGas;
      // Svingeknappene har hver sin farge (lilla venstre, oransje høyre) så barna skiller dem fra hverandre.
      btn(L.left, '#8e44d6', st.left, hl === 'steer', arrow(-1), null, true);
      btn(L.right, '#ff8c1a', st.right, hl === 'steer', arrow(1), null, true);
      btn(L.brake, '#e8423f', st.brake, hl === 'brake', none, 'STOPP');
      btn(L.gas, '#3bb34a', st.gas || (auto && !st.brake && this.state === 'racing'), hl === 'gas', none, 'KJØR');
    }
  }

  RG.Race = Race;
})(window.RG);
