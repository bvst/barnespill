// Automated checks: page loads without errors, tracks don't overlap themselves,
// every track can be finished, and screenshots of menus + racing.
// Usage: node tools/test.js [screenshotDir]
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');

(async () => {
  const outDir = process.argv[2] || path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(outDir, { recursive: true });
  const srv = await serve(8124);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ ...devices['iPad (gen 7) landscape'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8124/index.html');
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, '01-title.png') });

  // 1. Track geometry: no part of the road may come close to another part.
  const geo = await page.evaluate(() => RG.TRACKS.map((def, i) => {
    const T = RG.getTrack(i);
    let worst = Infinity;
    const gap = Math.ceil((T.width * 2.5) / T.step);
    for (let a = 0; a < T.N; a += 2) {
      for (let b = a + gap; b < T.N; b += 2) {
        if (T.N - b + a < gap) continue;
        const d = Math.hypot(T.s[a].x - T.s[b].x, T.s[a].y - T.s[b].y);
        if (d < worst) worst = d;
      }
    }
    return { name: def.name, length: Math.round(T.length), width: T.width, minGap: Math.round(worst), ok: worst > T.width + 60 };
  }));
  console.table(geo);

  // 2. Simulate races: the "player" is driven by the AI at a decent skill.
  const sims = await page.evaluate(() => {
    const out = [];
    for (let i = 0; i < RG.TRACKS.length; i++) {
      for (const veh of ['kart', 'racer', 'truck', 'scooter']) {
        const r = new RG.Race({ trackIndex: i, charId: 'fox', vehicleId: veh, settings: {} });
        r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
        let steps = 0;
        while (!r.player.finished && steps < 120 * 400) { r.step(1 / 120, { steer: 0 }); steps++; }
        out.push({ track: RG.TRACKS[i].name, veh, finished: r.player.finished, place: r.player.place, time: r.player.finishTime && +r.player.finishTime.toFixed(1), aiFinished: r.cars.filter((c) => c.finished).length });
      }
    }
    return out;
  });
  console.table(sims);

  // 2b. Shortcuts: a driver that always takes them must finish (laps still count)
  //     and be faster than one that never does; opponents should use them too.
  const sc = await page.evaluate(() => {
    const ti = RG.TRACKS.findIndex((t) => t.shortcuts);
    const run = (force) => {
      const r = new RG.Race({ trackIndex: ti, charId: 'fox', vehicleId: 'kart', settings: {} });
      r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
      r.player.ai.forceShortcut = force;
      if (!force) r.T.shortcuts.forEach((_, k) => { r.player.ai.scLap[k] = 'never'; });
      const used = new Set();
      let n = 0, lastLap = 0;
      while (!r.player.finished && n < 120 * 400) {
        if (!force) r.T.shortcuts.forEach((_, k) => { r.player.ai.scLap[k] = r.player.lap; });
        r.step(1 / 120, { steer: 0 }); n++;
        for (const c of r.cars) if (c.onSc) used.add(c.name);
      }
      return { force, finished: r.player.finished, time: r.player.finishTime && +r.player.finishTime.toFixed(1), lap: r.player.lap, carsUsingShortcuts: used.size };
    };
    return [run(true), run(false)];
  });
  console.table(sc);
  const shortcutOk = sc[0].finished && sc[1].finished && sc[0].time < sc[1].time && sc[1].carsUsingShortcuts > 0;
  console.log('Shortcuts work:', shortcutOk);

  // Remember everything the game says, to check that each sentence is in tools/phrases.json (and has a clip).
  await page.evaluate(() => { window.__said = []; const say = RG.Voice.say.bind(RG.Voice); RG.Voice.say = (t) => { window.__said.push(t); say(t); }; });

  // 3. Click through the menus (every driver and vehicle, so each is said) and start a race on track 1.
  await page.click('[data-action=play]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '02-chars.png') });
  const nChars = await page.$$eval('#char-grid .card', (c) => c.length);
  for (let i = 1; i <= nChars; i++) await page.click('#char-grid .card:nth-child(' + i + ')');
  await page.click('#char-grid .card:nth-child(7)');
  await page.click('[data-action=to-vehicles]');
  await page.waitForTimeout(300);
  for (let i = 4; i >= 1; i--) await page.click('#veh-grid .card:nth-child(' + i + ')');
  await page.screenshot({ path: path.join(outDir, '03-vehicles.png') });
  await page.click('[data-action=to-tracks]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '04-tracks.png') });
  await page.click('#track-grid .card:nth-child(1)');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, '05-countdown.png') });
  // hold GO (right edge of the screen) with a real touch-like pointer
  const vp = page.viewportSize();
  await page.mouse.move(vp.width - 60, vp.height - 70);
  await page.mouse.down();
  await page.waitForTimeout(4500);
  await page.screenshot({ path: path.join(outDir, '06-racing.png') });
  await page.mouse.up();
  // fast forward to the finish
  await page.evaluate(() => {
    const r = RG.game.race;
    r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
    let n = 0;
    while (!r.ended && n < 120 * 400) { r.step(1 / 120, { steer: 0 }); n++; }
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, '07-results.png') });

  // 3b. Speech in races: play every other track from the results screen ("Neste bane"), drive the wrong
  //     way on one and into the sea on the beach track, so those sentences are said too.
  for (let ti = 1; ti < geo.length; ti++) {
    await page.click('#btn-next');
    await page.waitForTimeout(100);
    await page.evaluate((ti) => {
      const r = RG.game.race;
      let n = 0;
      while (r.state === 'countdown') { r.step(1 / 120, { steer: 0 }); n++; }
      const p = r.player;
      if (ti === 1) { // turn around and drive the wrong way
        const s = r.T.s[p.idx];
        p.angle = Math.atan2(-s.ty, -s.tx);
        for (let k = 0; k < 120 * 2; k++) r.step(1 / 120, { steer: 0, gas: true });
      }
      if (r.T.sea.length) { // drive into the sea
        for (let k = 0; k < 120 * 2; k++) r.step(1 / 120, { steer: 0, gas: true });
        p.x = 1800; p.y = 2600; p.idx = r.T.nearestIdx(800, 2300);
        r.trackPos(p); r.items(p);
      }
      r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
      while (!r.ended && n < 120 * 400) { r.step(1 / 120, { steer: 0 }); n++; }
    }, ti);
  }
  await page.waitForTimeout(300);
  const speech = { fail: [] };
  {
    const phrases = require('./phrases.json');
    const said = [...new Set(await page.evaluate(() => window.__said))];
    const clean = await page.evaluate((t) => t.map((x) => x.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim()), said);
    const keys = await page.evaluate((t) => t.map((x) => RG.voiceKey(x)), clean);
    const missing = [...new Set(clean.filter((t, i) => phrases[keys[i]] !== t))];
    console.log('Speech: said', said.length, 'of', Object.keys(phrases).length, 'sentences; not in tools/phrases.json:', missing);
    for (const t of ['Feil vei! Snu!', 'Plask!', 'Siste runde!', 'Mål!', 'Runde to!', 'Velg en bane!']) if (!clean.includes(t)) speech.fail.push('not said: ' + t);
    if (missing.length) speech.fail.push('phrases missing');
    const root = path.join(__dirname, '..');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    const clips = await page.evaluate(() => [...RG.Clips.have]);
    const bad = clips.filter((k) => !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
    if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('not in voice.js: ' + f);
    if (!sw.includes("'./voice.js'")) bad.push('voice.js not in sw.js');
    console.log('Voice clips:', clips.length, 'problems:', bad);
    if (bad.length) speech.fail.push('voice clips');
    if (clips.length) {
      const plays = await page.evaluate(async () => { RG.Voice.say('Velg en bane!'); await new Promise((r) => setTimeout(r, 800)); return !!RG.Clips.src; });
      console.log('Clip plays:', plays);
      if (!plays) speech.fail.push('clip does not play');
    }
    // sound off silences the voice too
    const mutedOk = await page.evaluate(async () => {
      RG.audio.setEnabled(false); RG.Clips.src = null; RG.Voice.say('Velg en bane!');
      await new Promise((r) => setTimeout(r, 800));
      const ok = !RG.Clips.src; RG.audio.setEnabled(true); return ok;
    });
    if (!mutedOk) speech.fail.push('voice plays with sound off');
    if (!said.length) speech.fail.push('nothing was said');
    console.log('Speech works:', !speech.fail.length, speech.fail);
  }
  await page.evaluate(() => RG.Voice.stop());

  // later tracks, in-race view
  // 2c. Ocean track: everyone jumps the ramp, nobody falls in by accident,
  //     and a car that drives into the sea is put back on the road.
  const oc = await page.evaluate(() => {
    const ti = RG.TRACKS.findIndex((t) => t.jumps);
    const r = new RG.Race({ trackIndex: ti, charId: 'fox', vehicleId: 'truck', settings: {} });
    r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
    const jumps = {}, splashes = {}, tunnel = {};
    let n = 0;
    const was = new Map();
    while (!r.player.finished && n < 120 * 400) {
      r.step(1 / 120, { steer: 0 }); n++;
      for (const c of r.cars) {
        if (c.air > 0 && !was.get(c)) jumps[c.name] = (jumps[c.name] || 0) + 1;
        was.set(c, c.air > 0);
        if (c.splash > 1.09) splashes[c.name] = (splashes[c.name] || 0) + 1;
        if (r.T.tunnel[c.idx]) tunnel[c.name] = true;
      }
    }
    // drive the player into the sea on purpose
    const r2 = new RG.Race({ trackIndex: ti, charId: 'fox', vehicleId: 'kart', settings: {} });
    r2.state = 'racing';
    const p = r2.player;
    p.x = 0; p.y = 1900; p.idx = r2.T.nearestIdx(0, 2500); p.vx = 0; p.vy = 0;
    // put it in open water next to (not inside) the tunnel: move far off the road sideways
    p.x = 1800; p.y = 2600; p.idx = r2.T.nearestIdx(800, 2300);
    r2.trackPos(p); r2.items(p);
    const splashed = p.splash > 0;
    for (let k = 0; k < 200; k++) r2.step(1 / 120, { steer: 0 });
    const back = !p.offroad && p.splash <= 0;
    return { finished: r.player.finished, time: r.player.finishTime && +r.player.finishTime.toFixed(1), place: r.player.place,
      laps: r.def.laps, jumpsPerCar: jumps, splashes, carsThroughTunnel: Object.keys(tunnel).length, splashed, back,
      tunnelRuns: r.T.tunnelRuns.length, jumpGap: r.T.jumps[0] && Math.round(r.T.jumps[0].gapLen) };
  });
  console.log('Ocean:', JSON.stringify(oc));
  const oceanOk = oc.finished && oc.tunnelRuns === 1 && oc.carsThroughTunnel === 5 && Object.keys(oc.splashes).length === 0 &&
    Object.keys(oc.jumpsPerCar).length === 5 && oc.jumpsPerCar.Frida === oc.laps && Object.values(oc.jumpsPerCar).every((v) => v >= oc.laps - 1) && oc.splashed && oc.back;
  console.log('Ocean track works:', oceanOk);

  // 2d. Stunt Park: every car goes through both loops and both wall-rides on each lap,
  //     and stays on the road there (walls); every track draws in 3D without errors.
  const st = await page.evaluate(() => {
    const ti = RG.TRACKS.findIndex((t) => t.loops && t.loops.length > 1);
    const r = new RG.Race({ trackIndex: ti, charId: 'fox', vehicleId: 'racer', settings: {} });
    r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
    let maxOff = 0, n = 0;
    const loopHits = {};
    while (!r.player.finished && n < 120 * 400) {
      r.step(1 / 120, { steer: 0 }); n++;
      for (const c of r.cars) {
        const sp = r.T.special[c.idx];
        if (sp >= 2) maxOff = Math.max(maxOff, Math.abs(c.latDist) - r.T.width / 2);
        if (sp === 3) loopHits[c.name] = true;
      }
    }
    const draw = [];
    const r3 = RG.has3D ? new RG.Renderer3D(document.createElement('canvas')) : null;
    if (r3) {
      r3.resize(400, 300);
      RG.TRACKS.forEach((d, i) => {
        try {
          const race = new RG.Race({ trackIndex: i, charId: 'cat', vehicleId: 'truck', settings: {} });
          for (let k = 0; k < 120 * 5; k++) race.step(1 / 120, { steer: 0 });
          r3.render(race, 1 / 60, 'behind', 400, 300);
          r3.render(race, 1 / 60, 'above', 400, 300);
          draw.push(true);
        } catch (e) { draw.push(d.name + ': ' + e.message); }
      });
    }
    return { has3D: RG.has3D, finished: r.player.finished, time: r.player.finishTime && +r.player.finishTime.toFixed(1), carsInLoops: Object.keys(loopHits).length, maxOutsideRoadInStunts: Math.round(maxOff), draw };
  });
  console.log('Stunts & 3D:', JSON.stringify(st));
  const stuntOk = st.has3D && st.finished && st.carsInLoops === 5 && st.maxOutsideRoadInStunts <= 0 && st.draw.length === geo.length && st.draw.every((x) => x === true);
  console.log('Stunts and 3D drawing work:', stuntOk);

  // ocean screenshots: finish bushes, tunnel, flying over the water
  for (const [name, target] of [['finish', 'start'], ['tunnel', 'tunnel'], ['jump', 'jump']]) {
    await page.evaluate((target) => {
      const ti = RG.TRACKS.findIndex((t) => t.jumps);
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      RG.game.race = new RG.Race({ trackIndex: ti, charId: 'rabbit', vehicleId: 'kart', settings: {}, onFinish() {} });
      const r = RG.game.race;
      r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
      const T = r.T;
      const stop = target === 'start' ? () => r.state === 'racing' && r.time > 0.6
        : target === 'tunnel' ? () => T.tunnel[r.player.idx] && r.player.idx > T.tunnelRuns[0].start + 60
        : () => r.player.air > 0 && r.player.air < r.player.airMax * 0.55;
      for (let n = 0; n < 120 * 120 && !stop(); n++) r.step(1 / 120, { steer: 0 });
      r.paused = true;
      for (let k = 0; k < 60; k++) r.updateCamera(1 / 60);
    }, target);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, '11-ocean-' + name + '.png') });
  }

  // shortcut entrance view
  await page.evaluate(() => {
    const ti = RG.TRACKS.findIndex((t) => t.shortcuts);
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    RG.game.race = new RG.Race({ trackIndex: ti, charId: 'bear', vehicleId: 'kart', settings: {}, onFinish() {} });
    const r = RG.game.race;
    r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
    r.player.ai.forceShortcut = true;
    const a = r.T.shortcuts[0].a;
    for (let n = 0; n < 120 * 60 && !(r.player.idx > a - 25 && r.player.idx < a + 40 && r.player.lap === 1); n++) r.step(1 / 120, { steer: 0 });
    for (let n = 0; n < 40; n++) r.step(1 / 120, { steer: 0 });
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, '08-shortcut.png') });

  for (const ti of [5, 6, 7, 8]) {
    await page.evaluate((ti) => {
      RG.game.race = null;
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      RG.game.race = new RG.Race({ trackIndex: ti, charId: 'robot', vehicleId: 'truck', settings: {}, onFinish() {} });
      const r = RG.game.race;
      r.playerControl = function (car, input, dt) { this.aiControl(car, dt); };
      for (let n = 0; n < 120 * 12; n++) r.step(1 / 120, { steer: 0 });
    }, ti);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, '08-track' + (ti + 1) + '.png') });
  }

  // phone portrait + landscape layout check
  const phone = await browser.newContext({ ...devices['iPhone 13 landscape'] });
  const pp = await phone.newPage();
  pp.on('pageerror', (e) => errors.push('phone: ' + e.message));
  await pp.goto('http://localhost:8124/index.html');
  await pp.waitForTimeout(500);
  await pp.screenshot({ path: path.join(outDir, '09-phone-title.png') });
  await pp.evaluate(() => {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    RG.game.race = new RG.Race({ trackIndex: 0, charId: 'frog', vehicleId: 'scooter', settings: {}, onFinish() {} });
  });
  await pp.waitForTimeout(4200);
  await pp.screenshot({ path: path.join(outDir, '10-phone-race.png') });

  // 4. Offline: service worker installs and the page reloads with the network gone.
  const off = await browser.newContext({ serviceWorkers: 'allow' });
  const op = await off.newPage();
  await op.goto('http://localhost:8124/index.html');
  await op.evaluate(() => navigator.serviceWorker.ready);
  await op.waitForTimeout(500);
  await off.setOffline(true);
  await op.reload();
  await op.waitForTimeout(800);
  const offlineOk = await op.evaluate(() => typeof RG !== 'undefined' && !!RG.Race && document.querySelector('.screen.active') !== null);
  console.log('Offline reload works:', offlineOk);

  console.log('Errors:', errors.length ? errors : 'none');
  await browser.close();
  srv.close();
  const allOk = geo.every((g) => g.ok) && sims.every((s) => s.finished) && shortcutOk && oceanOk && stuntOk && offlineOk && !speech.fail.length && !errors.length;
  console.log(allOk ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})();
