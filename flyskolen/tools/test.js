// Automatisk test av Flyskolen: setter sammen fly med fingeren, letter, styrer, lander, prøver «Hvordan virker det?»,
// sjekker at alt virker offline, og tar skjermbilder.
// Bruk: node tools/test.js [mappe-for-skjermbilder]     (ONLY=ipad-land for én skjermstørrelse, VERBOSE=1 for alle sjekker)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const serve = require('./serve');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } else if (process.env.VERBOSE) console.log('ok  ', msg); };

(async () => {
  // Filene i sw.js må finnes, alle skript og taleklipp må være med, og hver setning må ha et taleklipp.
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const f of fs.readdirSync(path.join(root, 'js'))) check(listed.includes('js/' + f), 'sw.js misses js/' + f);
  const box = { window: {} }; box.window.FLY = box.FLY = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8').replace("'use strict';", '') + fs.readFileSync(path.join(root, 'js', 'voicelist.js'), 'utf8').replace("'use strict';", ''), box);
  const F = box.FLY;
  for (const k of Object.keys(F.PHRASES)) { check(fs.existsSync(path.join(root, 'voice', k + '.mp3')), 'no voice clip for ' + k); check(F.VOICE_FILES.includes(k), 'voicelist misses ' + k); check(listed.includes('voice/' + k + '.mp3'), 'sw.js misses voice/' + k); }
  for (const k of F.VOICE_FILES) check(k in F.PHRASES, 'voice clip without text: ' + k);
  const src = ['home', 'flight', 'explain'].map((f) => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8')).join('\n');
  for (const m of src.matchAll(/'((?:f|p|build|tap|name|hello|explain)_[a-z_0-9]+)'/g)) if (!m[1].endsWith('_')) check(m[1] in F.PHRASES, 'code says unknown phrase ' + m[1]);
  for (const e of F.EXPLAINS) for (let i = 1; i <= e.steps; i++) check((e.id + '_' + i) in F.PHRASES, 'no text for ' + e.id + '_' + i);
  for (const id of Object.keys(F.PART_SAY)) for (const p of F.PARTS) check(F.PART_SAY[id][p] in F.PHRASES, 'no text for part ' + id + '/' + p);

  const srv = await serve(8153);
  const browser = await chromium.launch();
  const sizes = [['ipad-land', 1180, 820], ['phone-land', 844, 390], ['ipad-port', 820, 1180], ['phone-port', 390, 844]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow', hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8153/index.html');
    const wait = (ms) => page.waitForTimeout(ms);
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${name}-${n}.png` }); };
    const tap = async (id) => { const p = await ev((id) => FLY.ui.hit(id), id); check(!!p, name + ': button ' + id + ' is on screen'); if (p) await page.mouse.click(p.x, p.y); await wait(120); };
    const until = async (fn, ms, arg) => { for (let t = 0; t < ms; t += 100) { if (await ev(fn, arg)) return true; await wait(100); } return false; };
    await wait(400);
    await shot('0-home');

    for (const id of ['prop', 'pass', 'jager']) {
      // ---- verkstedet: dra to deler på plass, trykk på de to andre ----
      await ev(() => FLY.ui.go('home')); await wait(150);
      await tap('plane_' + id);
      check(await ev(() => FLY.ui.scene) === 'plane', name + ' ' + id + ': card opens the workshop');
      check(await ev(() => Object.keys(FLY.home.w.loose).length) === 4, name + ' ' + id + ': four loose parts');
      check(!(await ev(() => FLY.ui.hit('fly'))), name + ' ' + id + ': no fly button before the plane is built');
      await wait(300);
      if (id === 'prop') await shot('1-workshop');
      const parts = ['hale', 'vinge', 'motor', 'hjul'];
      for (let i = 0; i < 4; i++) {
        const q = await ev(([id, p]) => { const L = FLY.home.wsLayout(), lp = FLY.home.w.loose[p], bc = FLY.home.boxC(id, p); return { x: lp.x, y: lp.y, tx: L.cx + bc.x * L.sc, ty: L.cy + bc.y * L.sc }; }, [id, parts[i]]);
        if (i === 0) {     // slipp på feil sted: delen går tilbake til benken
          await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + 30, q.y - 50, { steps: 4 }); await page.mouse.up(); await wait(500);
          check(await ev((p) => !!FLY.home.w.loose[p], parts[i]), name + ' ' + id + ': part dropped in the wrong place stays loose');
        }
        if (i < 2) { await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.tx, q.ty + 40, { steps: 8 }); await page.mouse.up(); }
        else await page.mouse.click(q.x, q.y);
        check(await until((p) => !FLY.home.w.loose[p], 2500, parts[i]), name + ' ' + id + ': part ' + parts[i] + ' goes on');
      }
      check(await ev((id) => FLY.S.built[id] === true, id), name + ' ' + id + ': plane is built and saved');
      await wait(700);
      if (id === 'jager') await shot('2-built');
      // trykk på en del: stemmen forteller om den
      const wing = await ev((id) => { const L = FLY.home.wsLayout(), bc = FLY.home.boxC(id, 'hale'); return { x: L.cx + bc.x * L.sc, y: L.cy + bc.y * L.sc }; }, id);
      await page.mouse.click(wing.x, wing.y); await wait(150);
      check(await ev(() => FLY.home.w.glow) === 'hale', name + ' ' + id + ': tapping a part lights it up');

      // ---- flyturen ----
      await tap('fly');
      check(await ev(() => FLY.ui.scene) === 'flight', name + ' ' + id + ': fly button starts the flight');
      if (id === 'pass') {
        check(await ev(() => FLY.flight.f.state) === 'board', name + ': passengers board first');
        await wait(900); await shot('3-boarding');
        await page.mouse.click(w * 0.6, h * 0.4); await wait(200);
      }
      check(await ev(() => FLY.flight.f.state) === 'fly', name + ' ' + id + ': ready to fly');
      const L = await ev(() => { const L = FLY.flight.layout(); return { lever: L.lever, px: L.px, py: L.py }; });
      const lx = L.lever.x + L.lever.w / 2;
      // prøver å lette uten fart: flyet blir stående
      await page.mouse.move(w * 0.6, h * 0.2); await page.mouse.down(); await wait(400); await page.mouse.up();
      check(await ev(() => !FLY.flight.f.air && FLY.flight.f.v < 5), name + ' ' + id + ': cannot take off without speed');
      // full gass
      await page.mouse.move(lx, L.lever.y + L.lever.h - 20); await page.mouse.down(); await page.mouse.move(lx, L.lever.y + 5, { steps: 6 }); await page.mouse.up();
      check(await ev(() => FLY.flight.f.th > 0.95), name + ' ' + id + ': throttle lever goes to full');
      await ev(() => { FLY.ui.timeScale = 3; });
      check(await until(() => FLY.flight.f.v >= FLY.flight.f.P.vto, 9000), name + ' ' + id + ': reaches take-off speed');
      check(await ev(() => !FLY.flight.f.air), name + ' ' + id + ': stays on the ground until the finger says up');
      await page.mouse.move(w * 0.6, h * 0.12); await page.mouse.down();
      check(await until(() => FLY.flight.f.air && FLY.flight.f.alt > 200, 5000), name + ' ' + id + ': takes off and climbs');
      await ev(() => { FLY.ui.timeScale = 1; });
      await shot('4-' + id + '-climb');
      if (id !== 'prop') {
        check(await ev(() => FLY.flight.f.gearK > 0.9), name + ' ' + id + ': wheels are out after take-off');
        await page.mouse.up(); await tap('gear');
        check(await until(() => FLY.flight.f.gearK < 0.05, 2500), name + ' ' + id + ': wheel button pulls the wheels in');
      } else { check(!(await ev(() => FLY.ui.hit('gear'))), name + ': propeller plane has no wheel button'); await page.mouse.up(); }
      if (id === 'jager') {
        await tap('ab');
        await ev(() => { FLY.ui.timeScale = 3; });
        check(await until(() => FLY.flight.f.boom, 9000), name + ': afterburner breaks the sound barrier');
        await ev(() => { FLY.ui.timeScale = 1; });
        await wait(150); await shot('5-jager-boom');
        await tap('loop');
        check(await ev(() => FLY.flight.f.loopT > 0), name + ': loop button makes a loop');
        await wait(1900);
      }
      // stjerner: fly rett gjennom en bue
      const s0 = await ev(() => { const f = FLY.flight.f, s = FLY.flight.starsNear(f.x + 2000, f.x + f.D * 0.5)[0]; f.x = s.x - 700; f.alt = s.alt - 30; f.pitch = 0; return f.stars; });
      await ev(() => { FLY.ui.timeScale = 2; });
      check(await until((s0) => FLY.flight.f.stars > s0, 4000, s0), name + ' ' + id + ': flying through stars collects them');
      // for lite gass: flyet synker, men faller ikke ned
      await ev(() => { const f = FLY.flight.f; f.alt = Math.max(f.alt, 900); f.th = 0; f.ab = false; });
      const a0 = await ev(() => FLY.flight.f.alt);
      check(await until(() => FLY.flight.f.v < FLY.flight.f.P.vto * 0.75, 12000), name + ' ' + id + ': slows down without throttle');
      await wait(500);
      check(await ev((a0) => FLY.flight.f.alt < a0, a0), name + ' ' + id + ': sinks when it flies too slowly');
      // utenfor rullebanen: spretter opp igjen
      await ev(() => { const f = FLY.flight.f; f.x = f.D * 0.3; f.alt = 30; f.pitch = -0.1; f.v = f.P.vto; });
      check(await until(() => FLY.flight.f.force > 0, 3000), name + ' ' + id + ': bounces up again outside the runway');
      check(await ev(() => FLY.flight.f.air && FLY.flight.f.alt >= 0), name + ' ' + id + ': still flying after the bounce');
      // innflyging: hjulene inne gir et nytt forsøk, så landing
      await ev(() => { const f = FLY.flight.f; f.th = 0.75; f.v = f.P.vto * 1.2; f.x = f.D - 600; f.alt = 260; f.pitch = 0; f.force = 0; });
      // fingeren nede på rullebanen: flyet flyr dit fingeren er
      const gy = await ev(() => FLY.flight.layout().baseG);
      await page.mouse.move(w * 0.6, gy + 15); await page.mouse.down();
      if (id !== 'prop') {
        check(await until(() => FLY.flight.f.force > 0, 5000), name + ' ' + id + ': landing with the wheels in bounces');
        check(await ev(() => FLY.flight.f.gear), name + ' ' + id + ': the wheels come out for the next try');
        await ev(() => { const f = FLY.flight.f; f.x = f.D - 300; f.gearK = 1; });
      }
      check(await until(() => !FLY.flight.f.air && FLY.flight.f.touched, 9000), name + ' ' + id + ': lands on the runway');
      await page.mouse.up();
      await shot('6-' + id + '-landed');
      await page.mouse.move(lx, L.lever.y + L.lever.h * 0.3); await page.mouse.down(); await page.mouse.move(lx, L.lever.y + L.lever.h + 10, { steps: 5 }); await page.mouse.up();
      check(await until(() => FLY.flight.f.state === 'done', 9000), name + ' ' + id + ': brakes to a stop');
      await ev(() => { FLY.ui.timeScale = 1; });
      check(await ev((id) => FLY.S.stars[id] > 0 && JSON.parse(localStorage.getItem('flyskolen_v1')).stars[id] === FLY.S.stars[id], id), name + ' ' + id + ': stars are saved');
      await wait(1300); await shot('7-' + id + '-done');
      await tap('dagain');
      check(await ev(() => { const f = FLY.flight.f; return f.state === 'fly' && Math.round(f.x / f.D) === 1 && f.v === 0 && f.stars === 0; }), name + ' ' + id + ': can fly on from the new airport');
      check(await ev(() => { const f = FLY.flight.f; return [f.x, f.alt, f.v, f.pitch].every(Number.isFinite); }), name + ' ' + id + ': numbers are sane');
      await tap('fhome');
      check(await ev(() => FLY.ui.scene) === 'plane', name + ' ' + id + ': home button goes back to the workshop');
      await tap('back');
    }
    check(await ev(() => FLY.ui.scene) === 'home', name + ': back on the front page');

    // ---- Hvordan virker det? ----
    await tap('explain');
    check(await ev(() => FLY.ui.scene) === 'explainMenu', name + ': explain menu opens');
    await wait(200); await shot('8-explain-menu');
    const bp = (x, y) => ev(([x, y]) => { const b = FLY.explain.box; return { x: b.ox + x * b.s, y: b.oy + y * b.s }; }, [x, y]);
    for (const e of F.EXPLAINS) {
      await tap('ex_' + e.id);
      check(await ev(() => FLY.ui.scene) === 'explain', name + ': opens ' + e.id);
      for (let s = 1; s <= e.steps; s++) {
        check(await ev(() => FLY.explain.cur.step) === s, name + ' ' + e.id + ': step ' + s);
        await wait(350);
        if (e.id === 'vinge' && s === 4) {
          const a = await bp(82, 470), b = await bp(82, 190);
          await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 5 });
          check(await until(() => FLY.explain.cur.alt > 0.5, 4000), name + ': more speed lifts the little plane');
          await page.mouse.move(a.x, a.y, { steps: 5 }); await page.mouse.up();
          check(await until(() => FLY.explain.cur.alt < 0.3, 4000), name + ': less speed and it comes down again');
        }
        if (e.id === 'propell' && s === 4) {
          const a = await bp(715, 300); await wait(600); const w0 = await ev(() => FLY.explain.cur.w);
          for (let i = 0; i < 8; i++) { await page.mouse.click(a.x, a.y); await wait(40); }
          check(await ev((w0) => FLY.explain.cur.w > w0 + 5, w0), name + ': tapping spins the propeller faster');
        }
        if (e.id === 'jet' && s === 4) { const a = await bp(420, 82); await page.mouse.click(a.x, a.y); await wait(100); check(await ev(() => FLY.explain.cur.bal > 0), name + ': the balloon flies off'); }
        if (e.id === 'ror' && (s === 2 || s === 3)) {
          const a = await bp(850, 400), b = await bp(s === 2 ? 850 : 920, s === 2 ? 470 : 400);
          await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 4 }); await wait(150);
          check(await ev((s) => (s === 2 ? FLY.explain.cur.dy : FLY.explain.cur.dx) > 0.6, s), name + ': the stick moves the ' + (s === 2 ? 'elevator' : 'ailerons'));
          await page.mouse.up();
        }
        await wait(250); await shot('9-' + e.id + '-' + s);
        await tap('next');
      }
      check(await ev(() => FLY.ui.scene) === 'explainMenu', name + ' ' + e.id + ': last step goes back to the menu');
    }
    await tap('back');
    // lyd av/på huskes
    await tap('mute');
    check(await ev(() => FLY.audio.isMuted() && JSON.parse(localStorage.getItem('flyskolen_v1')).muted), name + ': mute is remembered');
    await tap('mute');

    // ---- offline ----
    await ev(() => navigator.serviceWorker.ready);
    await wait(1500);
    await ctx.setOffline(true);
    await page.reload();
    await wait(500);
    check(await ev(() => typeof FLY !== 'undefined' && FLY.ui.scene === 'home'), name + ': works offline');
    check(await ev(() => FLY.S.built.prop && FLY.S.stars.jager > 0), name + ': progress is still there after reload');
    check(await ev(() => fetch('voice/f_landed.mp3').then((r) => r.ok).catch(() => false)), name + ': voice clips work offline');
    check(await ev(() => fetch('icons/icon-512.png').then((r) => r.ok).catch(() => false)), name + ': icons work offline');
    check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  srv.close();
  console.log(fail.length ? fail.length + ' FAILED' : 'ALL OK');
  process.exit(fail.length ? 1 : 0);
})();
