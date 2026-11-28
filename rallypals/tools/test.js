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
  const browser = await chromium.launch();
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

  // 3. Click through the menus and start a race on track 1.
  await page.click('[data-action=play]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '02-chars.png') });
  await page.click('#char-grid .card:nth-child(7)');
  await page.click('[data-action=to-vehicles]');
  await page.waitForTimeout(300);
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

  // later tracks, in-race view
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

  for (const ti of [4, 5, 6]) {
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
  const allOk = geo.every((g) => g.ok) && sims.every((s) => s.finished) && shortcutOk && offlineOk && !errors.length;
  console.log(allOk ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
  process.exit(allOk ? 0 : 1);
})();
