// Automatisk test av Badebukkene: spiller hele fortellingen med fingeren, feil ringer og våte bukker medregnet, og sjekker offline.
// Tiden spoles og bildet tegnes ikke mens testen spiller, så den er rask også uten skjermkort.
// Bruk: node tools/test.js     (ONLY=ipad-land for én skjermstørrelse, VERBOSE=1 for alle sjekker, PORT=8157)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const serve = require('./serve');
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } else if (process.env.VERBOSE) console.log('ok  ', msg); };
(async () => {
  const root = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const listed = [...read('sw.js').matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const d of ['js', 'img', 'icons', 'voice']) if (fs.existsSync(path.join(root, d))) for (const f of fs.readdirSync(path.join(root, d))) if (/\.(js|jpg|png|mp3)$/.test(f)) check(listed.includes(d + '/' + f), 'sw.js misses ' + d + '/' + f);
  const box = { window: {} }; box.window.BF = box.BF = {}; vm.runInNewContext(read('js/data.js'), box);
  const src = ['park', 'ring', 'slide', 'dive', 'bridge'].map((f) => read('js/' + f + '.js')).join('\n');
  for (const m of src.matchAll(/'((?:intro|ring|slide|dive|bridge|end)_\w+)'(?! \+)/g)) if (!m[1].endsWith('_')) check(m[1] in box.BF.PHRASES, 'code says unknown phrase ' + m[1]);
  for (const id of ['liten', 'mellom', 'stor']) for (const k of ['ring_ok_', 'slide_a_', 'bridge_']) check(k + id in box.BF.PHRASES, 'no text for ' + k + id);

  const port = +(process.env.PORT || 8157), srv = await serve(port);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sizes = [['ipad-land', 1180, 820], ['phone-land', 844, 390], ['phone-port', 390, 844]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow', hasTouch: true });
    const page = await ctx.newPage(), errors = [], ev = (fn, a) => page.evaluate(fn, a);
    page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const prep = () => ev(() => {
      BF.stage.render = () => { BF.stage.cam.updateMatrixWorld(); }; BF.audio.pace = 40; BF.game.speed = 0;
      const V = BF.fig.V3; let e = V(), a = V(); BF.stage.camTo = (p, q, dt, s) => { const k = dt === 0 ? 1 : 1 - Math.exp(-dt * (s || 4)); e.lerp(p, k); a.lerp(q, k); BF.stage.cam.position.copy(e); BF.stage.cam.lookAt(a); BF.stage.cam.updateMatrixWorld(); };
      window.sim = async (s, until) => { for (let i = 0; i < s * 30; i++) { if (until && until()) return true; BF.game.step(1 / 30); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 4)); } return !until; };
      window.pt = (x, y, z) => { const p = BF.game.screen(V(x, y, z)); return { x: p.x, y: p.y, ok: p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight }; };
    });
    const until = (src2, s) => ev(async ([c, s]) => sim(s, eval('()=>(' + c + ')')), [src2, s]);
    const tap = async (p, what) => { check(p.ok, `${name}: ${what} is on screen`); await page.mouse.click(p.x, p.y); };
    await page.goto(`http://localhost:${port}/`); await prep();
    const fits = await ev(() => [...document.querySelectorAll('#menu button, h1, #mute, #back')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })); check(fits, name + ': menu fits the screen');
    await page.click('#story');
    check(await ev(() => BF.game.name) === 'intro', name + ': story starts with the intro');
    check(await until("BF.game.name === 'ring'", 40), name + ': intro leads to the changing room');

    // ---- garderoben: for liten ring, for stor ring, så riktig ----
    await ev(() => sim(1));
    const drag = async (r, g) => {
      await until("!BF.game.scenes.ring.busy()", 8);
      const a = await ev((r) => { const p = BF.game.scenes.ring.r[r].o.position; return pt(p.x, p.y, p.z); }, r), b = await ev((g) => pt({ liten: -3.3, mellom: 0, stor: 3.3 }[g], 1, 0), g);
      check(a.ok && b.ok, `${name}: ring ${r} and goat ${g} are on screen`);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.up(); await ev(() => sim(0.8));
    };
    const on = (r) => ev((r) => BF.game.scenes.ring.r[r].on === true, r);
    await drag('liten', 'stor'); check(!(await on('liten')), name + ': too small ring pops off');
    await drag('stor', 'liten'); check(!(await on('stor')), name + ': too big ring falls down');
    for (const id of ['stor', 'liten', 'mellom']) { await drag(id, id); check(await on(id), `${name}: ring fits ${id}`); }
    check(await until("BF.game.name === 'slide'", 20), name + ': the story goes on to the slide');

    // ---- vannsklia ----
    for (const id of ['liten', 'mellom', 'stor']) {
      check(await until(`BF.game.scenes.slide.id === '${id}' && BF.game.scenes.slide.st === 'run'`, 30), `${name}: ${id} slides`);
      await page.mouse.move(w * 0.2, h * 0.6); await page.mouse.down(); await ev(() => sim(1.5)); const l = await ev(() => BF.game.scenes.slide.a);
      await page.mouse.move(w * 0.8, h * 0.6); await ev(() => sim(1.2)); const r = await ev(() => BF.game.scenes.slide.a); await page.mouse.up();
      check(l < -0.4 && r > 0.4, `${name}: the finger steers ${id} (${l.toFixed(2)}, ${r.toFixed(2)})`);
      check(await until("BF.game.scenes.slide.st === 'pool'", 30), `${name}: ${id} lands in the pool`);
    }
    check(await ev(() => BF.game.scenes.slide.total) > 5, name + ': ducks are collected');
    check(await until("BF.game.name === 'dive'", 40), name + ': on to the diving tower');

    // ---- stupetårnet ----
    await ev(() => sim(1.5)); let n = 0;
    for (; n < 9 && !(await ev(() => BF.game.scenes.dive.awake)); n++) {
      const id = ['liten', 'mellom', 'stor'][n % 3], q = await ev((id) => { const p = BF.game.act[id].root.position; return pt(p.x, p.y + 1.1 * BF.game.act[id].scale, p.z); }, id);
      await tap(q, id); check(await ev(() => BF.game.scenes.dive.sel) === id, `${name}: tapping picks ${id}`);
      await tap(await ev((k) => pt(5.5, [2, 4.1, 6.2][k] + 0.3, -0.6), n % 3), 'board ' + n % 3); check(await ev(() => BF.game.scenes.dive.jump && BF.game.scenes.dive.jump.h) === n % 3, `${name}: board ${n % 3} is used`);
      check(await until('!BF.game.scenes.dive.jump || BF.game.scenes.dive.awake', 14), `${name}: jump ${n + 1} is over`);
    }
    check(n >= 3 && n <= 7, `${name}: the bucket is full after ${n} jumps`);
    check(await until("BF.game.name === 'bridge'", 30), name + ': on to the water fight');

    // ---- vannkrigen: først blir bukken våt, så treffer vi ----
    check(await until("BF.game.scenes.bridge.st === 'throw'", 40), name + ': the troll splashes when nobody taps');
    let hits = 0;
    for (let i = 0; i < 40 && !(await ev(() => BF.game.scenes.bridge.over || BF.game.name === 'end')); i++) {
      if (!(await until("BF.game.scenes.bridge.over || (BF.game.scenes.bridge.st === 'up' && BF.game.act.troll.root.position.y > -1)", 25))) break;
      if (await ev(() => BF.game.scenes.bridge.over)) break;
      await tap(await ev(() => pt(BF.game.act.troll.root.position.x, 1.3, 2.5)), 'troll'); if (await ev(() => BF.game.scenes.bridge.st) === 'hit') hits++; await ev(() => sim(1.2));
    }
    check(hits === 9, `${name}: 2 + 3 + 4 hits win (${hits})`);
    check(await until("BF.game.name === 'end'", 30), name + ': on to the happy end');
    check(await until("!document.getElementById('win').hidden", 40), name + ': the end shows the buttons');
    await page.click('#whome'); check(await ev(() => BF.game.name) === 'title', name + ': home button');
    check(await ev(() => document.querySelectorAll('.go.done').length) === 4, name + ': four stars');
    // ---- én lek fra menyen, og på nytt ----
    await page.click('[data-go=ring]'); await ev(() => { BF.game.win(); return sim(2); }); check(!(await ev(() => document.getElementById('win').hidden)), name + ': a single game ends with the buttons');
    await page.click('#again'); check(await ev(() => BF.game.name === 'ring' && document.getElementById('win').hidden), name + ': again starts it over');
    await page.click('#home'); await page.click('#mute'); check(await ev(() => BF.audio.isMuted() && JSON.parse(localStorage.getItem('badebukkene_v1')).muted), name + ': mute is remembered');

    await ev(() => navigator.serviceWorker.ready); await page.waitForTimeout(1200); await ctx.setOffline(true); await page.reload();
    check(await ev(() => BF.game.name === 'title' && document.querySelectorAll('.go.done').length === 4), name + ': works offline with the stars kept');
    check(await ev(() => fetch('img/dive.jpg').then((r) => r.ok).catch(() => false)), name + ': images work offline');
    check(!errors.length, name + ': no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? fail.length + ' FAILED' : 'ALL OK'); process.exit(fail.length ? 1 : 0);
})();
