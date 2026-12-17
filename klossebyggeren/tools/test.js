// Automatisk test av Klossebyggeren: bygger fritt med trykk og dra, visker, maler, angrer, snur plata, lagrer,
// bygger alle modellene i byggeboka, og sjekker at alt virker offline. Tar også skjermbilder.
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
  for (const f of fs.readdirSync(path.join(root, 'icons'))) check(listed.includes('icons/' + f), 'sw.js misses icons/' + f);
  const box = { window: {} }; box.window.KB = box.KB = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8').replace("'use strict';", '') + fs.readFileSync(path.join(root, 'js', 'voicelist.js'), 'utf8').replace("'use strict';", ''), box);
  const K = box.KB;
  for (const k of Object.keys(K.PHRASES)) { check(fs.existsSync(path.join(root, 'voice', k + '.mp3')), 'no voice clip for ' + k); check(K.VOICE_FILES.includes(k), 'voicelist misses ' + k); check(listed.includes('voice/' + k + '.mp3'), 'sw.js misses voice/' + k); }
  for (const k of K.VOICE_FILES) check(k in K.PHRASES, 'voice clip without text: ' + k);
  const src = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  for (const m of src.matchAll(/(?:say|sayRare)\(\[?'([a-z_0-9]+)'/g)) if (!m[1].endsWith('_')) check(m[1] in K.PHRASES, 'code says unknown phrase ' + m[1]);

  const srv = await serve(8163);
  const browser = await chromium.launch();
  const sizes = [['ipad-land', 1180, 820], ['phone-land', 844, 390], ['ipad-port', 820, 1180], ['phone-port', 390, 844]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow', hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8163/index.html');
    const wait = (ms) => page.waitForTimeout(ms);
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${name}-${n}.png` }); };
    const count = () => ev(() => KB.app.G.world.bricks.size);
    const bricks = () => ev(() => KB.app.G.world.toJSON());
    const at = (x, y, z) => ev(([x, y, z]) => KB.app.at(x, y, z), [x, y, z]);
    const tapCell = async (x, y, z) => { const p = await at(x, y, z || 0); await page.mouse.click(p.x, p.y); await wait(60); };
    const has = async (t, x, y, z) => (await bricks()).some((b) => b[0] === t && b[2] === x && b[3] === y && b[4] === z);
    await wait(300);

    // ---- modellene i byggeboka er gyldige: alle klossene får plass og står på noe ----
    const bad = await ev(() => KB.MODELS.map((m) => { const wd = new KB.iso.World().load(m.bricks); let loose = 0; for (const b of wd.bricks.values()) if (!wd.supported(b)) loose++; return [m.id, m.bricks.length - wd.bricks.size, loose]; }).filter((q) => q[1] || q[2]));
    check(bad.length === 0, name + ': models with bricks that collide or float: ' + JSON.stringify(bad));
    check(await ev(() => KB.MODELS.every((m) => 'm_' + m.id in KB.PHRASES)), name + ': every model has a spoken name');
    check(await ev(() => document.querySelectorAll('#models .card canvas').length === KB.MODELS.length), name + ': every model has a picture on the front page');
    await shot('0-home');

    // ---- fri bygging ----
    await page.click('#newBuild'); await wait(250);
    check(await ev(() => KB.app.G.mode) === 'free', name + ': plus card starts free building');
    check(await ev(() => document.querySelectorAll('#pieces button').length) > 8, name + ': palette shows pieces');
    await tapCell(10, 10);
    check(await count() === 1 && await has('b2x4', 9, 10, 0), name + ': tap puts a 2x4 brick on the plate ' + JSON.stringify(await bricks()));
    await tapCell(10, 10, 3);
    check(await has('b2x4', 9, 10, 3), name + ': tapping the top of a brick stacks another on it');
    // dra: klossen følger fingeren og settes der fingeren slipper
    const a = await at(4, 4, 0), b = await at(4, 16, 0);
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
    check(await ev(() => !!KB.app.G.ghost), name + ': a see-through brick follows the finger');
    await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.up(); await wait(60);
    check(await has('b2x4', 3, 16, 0) && await count() === 3, name + ': dragging puts the brick where the finger lets go');
    // snu klossen
    await page.click('#bRot'); await tapCell(16, 4);
    check((await bricks()).some((q) => q[0] === 'b2x4' && q[5] === 1 && q[4] === 0 && q[2] === 16), name + ': turn button turns the next brick');
    await page.click('#bRot'); await page.click('#bRot'); await page.click('#bRot');
    // en annen kloss og farge
    await page.click('#tabs button[data-cat="roof"]'); await page.click('#pieces button[data-t="s2"]'); await page.click('#colors button[data-c="blue"]');
    await tapCell(18, 18);
    check((await bricks()).some((q) => q[0] === 's2' && q[1] === 'blue'), name + ': chosen piece and colour are used');
    // en bue: en figur kan stå under den
    await page.click('#tabs button[data-cat="special"]'); await page.click('#pieces button[data-t="arch6"]'); await tapCell(4, 21);
    await page.click('#pieces button[data-t="fig"]'); await tapCell(4, 21);
    check((await bricks()).some((q) => q[0] === 'fig' && q[4] === 0 && q[3] === 21), name + ': a figure fits under an arch ' + JSON.stringify((await bricks()).filter((q) => q[0] === 'fig')));
    await wait(300); await shot('1-free');
    // snu plata: trykk treffer fortsatt riktig rute
    for (let i = 1; i <= 4; i++) {
      await page.click('#bViewL'); await wait(80);
      const n0 = await count(); await tapCell(20, 2 + i * 2);
      check(await count() === n0 + 1 && (await bricks()).some((q) => q[0] === 'fig' && q[3] === 2 + i * 2 && q[4] === 0), name + ': tap lands on the right square with the plate turned ' + i + ' times');
    }
    // viskelær, maling og angre
    let n = await count();
    await page.click('#bErase'); await tapCell(10, 10, 6); await wait(60);
    check(await count() === n - 1 && !(await has('b2x4', 9, 10, 3)), name + ': eraser takes away the tapped brick');
    await page.click('#bUndo');
    check(await count() === n && await has('b2x4', 9, 10, 3), name + ': undo brings it back');
    await page.click('#colors button[data-c="yellow"]'); await page.click('#bPaint'); await tapCell(10, 10, 6);
    check((await bricks()).some((q) => q[1] === 'yellow' && q[4] === 3), name + ': paint tool recolours the brick');
    check(await count() === n, name + ': painting does not add bricks');
    await page.click('#bPaint');
    // lagring: hjem og inn igjen
    const saved = await bricks();
    await page.click('#bHome'); await wait(200);
    check(await ev(() => document.querySelectorAll('#slots .card.build').length) === 1, name + ': the build is on the front page');
    await page.reload(); await wait(400);
    await page.click('#slots .card.build'); await wait(250);
    check(JSON.stringify((await bricks()).sort()) === JSON.stringify(saved.sort()), name + ': the build is the same after closing and opening');
    // rydd: to trykk, og angre
    await page.click('#bClear'); check(await count() === n, name + ': one tap on the bin does not clear');
    await ev(() => document.getElementById('bClear').click()); check(await count() === 0, name + ': second tap clears the plate');
    await page.click('#bUndo'); check(await count() === n, name + ': undo brings everything back');
    // høyere enn taket går ikke
    await page.click('#tabs button[data-cat="brick"]'); await page.click('#pieces button[data-t="b1x1"]');
    for (let i = 0; i < 17; i++) { await ev(() => { const G = KB.app.G; const r = G.world.rest('b1x1', 0, 0, 0, 99); if (r.ok) G.world.add({ t: 'b1x1', c: 'red', x: r.x, y: r.y, z: r.z, r: 0 }); G.dirty = true; }); }
    check(await ev(() => KB.app.G.world.rest('b1x1', 0, 0, 0, 99).ok === false), name + ': the tower stops at the height limit');
    await page.click('#bHome'); await wait(150);
    // slett byggverket: to trykk
    await page.click('#slots .card.build .del'); check(await ev(() => KB.app.S.builds.length) === 1, name + ': one tap on delete keeps the build');
    await ev(() => document.querySelector('#slots .card.build .del').click()); await wait(100); check(await ev(() => KB.app.S.builds.length) === 0, name + ': second tap deletes it');

    // ---- byggeboka: bygg alle modellene ----
    const models = await ev(() => KB.MODELS.map((m) => m.id));
    for (const id of models) {
      await page.click(`#models .card[data-id="${id}"]`); await wait(250);
      check(await ev(() => KB.app.G.mode) === 'book', name + ' ' + id + ': card opens the building book');
      const steps = await ev(() => KB.app.G.model.steps.length);
      let wrongTried = false;
      for (let s = 0; s < steps; s++) {
        check(await ev(() => KB.app.G.step) === s, name + ' ' + id + ': at step ' + s);
        if (s === 1 && id === 'bil') await shot('2-book');
        for (;;) {
          // finn en kloss som mangler, og et punkt der fingeren treffer den
          const t = await ev((s) => {
            const G = KB.app.G, I = KB.iso;
            if (G.step !== s) return null;
            for (const t of G.left) {
              if (t.done) continue;
              const P = I.PIECE[t.b.t], s = I.sizeOf(P, t.b.r);
              const TW = G.V.TW, ok = (p) => p.x > 4 && p.y > 70 && p.x < innerWidth - 4 && p.y < innerHeight - document.getElementById('panel').offsetHeight - 4;
              for (let i = 0; i < s[0]; i++) for (let j = 0; j < s[1]; j++) for (let k = P.h; k > 0; k--) {
                const p = KB.app.at(t.b.x + i, t.b.y + j, t.b.z + k);
                // midt på toppen, midt på venstre side og midt på høyre side av cella
                for (const q of [p, { x: p.x - TW / 2, y: p.y + TW / 2 }, { x: p.x + TW / 2, y: p.y + TW / 2 }]) {
                  const g = I.pickGhosts(G.V, G.items, q.x, q.y);
                  if (ok(q) && g.length && g.some((e) => e.target === t) && g.every((e) => e.target === t || e.target.b.t !== t.b.t || e.target.b.c !== t.b.c)) return { t: t.b.t, c: t.b.c, x: q.x, y: q.y, front: g[0].target === t };
                }
              }
            }
            return null;
          }, s);
          if (!t) break;
          const n0 = await count();
          if (!wrongTried && await ev(() => KB.app.G.tray.some((q) => q.fake))) {
            wrongTried = true;
            await page.mouse.click(t.x, t.y); await wait(40);
            check(await count() === n0, name + ' ' + id + ': nothing happens before a brick is chosen');
            await ev(() => { const q = KB.app.G.tray.find((q) => q.fake); document.querySelector(`#pieces button[data-t="${q.t}"][data-c="${q.c}"]`).click(); });
            await page.mouse.click(t.x, t.y); await wait(40);
            check(await count() === n0, name + ' ' + id + ': a brick that does not match is not accepted');
          }
          await ev(([t, c]) => document.querySelector(`#pieces button[data-t="${t}"][data-c="${c}"]`).click(), [t.t, t.c]);
          await page.mouse.click(t.x, t.y); await wait(40);
          if (await count() !== n0 + 1) { check(false, name + ' ' + id + ': step ' + s + ' brick ' + t.t + ' was not placed ' + JSON.stringify(await ev(([x, y]) => { const G = KB.app.G, h = KB.iso.pick(G.V, G.items, x, y, true), el = document.elementFromPoint(x, y); return { x, y, sel: G.sel, hit: h && h.ghost.target.b, el: el && (el.id || el.className), tray: G.tray }; }, [t.x, t.y]))); break; }
        }
        if (await ev(([s]) => KB.app.G.step === s && KB.app.G.left.some((t) => !t.done), [s])) { check(false, name + ' ' + id + ': step ' + s + ' has a brick that cannot be tapped (try turning the plate)'); break; }
      }
      check(await ev((id) => KB.app.S.done[id] === true, id), name + ' ' + id + ': model is finished and saved');
      check(await ev(() => { const G = KB.app.G; return JSON.stringify(G.world.toJSON().sort()) === JSON.stringify(G.model.bricks.slice().sort()); }), name + ' ' + id + ': the built model matches the book');
      if (id === 'borg') { await wait(1700); check(await ev(() => !document.getElementById('win').hidden), name + ': the star shows when the model is done'); await shot('3-done'); await page.click('#bWinMore'); await wait(200); check(await ev(() => KB.app.G.mode === 'free' && KB.app.G.world.bricks.size > 50), name + ': «build on» opens the model in free building'); await shot('4-castle'); await page.click('#bHome'); }
      else await ev(() => KB.app.showHome());
      await wait(100);
    }
    check(await ev(() => document.querySelectorAll('#models .star').length === KB.MODELS.length), name + ': finished models get a star');

    // ---- offline ----
    await ev(() => navigator.serviceWorker.ready); await wait(500);
    await ctx.setOffline(true);
    await page.reload(); await wait(500);
    check(await ev(() => typeof KB !== 'undefined' && document.querySelectorAll('#models .card').length === KB.MODELS.length), name + ': works offline');
    await page.click('#newBuild'); await wait(200); await tapCell(12, 12);
    check(await count() === 1, name + ': can build offline');
    const audio = await ev(() => fetch('voice/hello.mp3').then((r) => r.ok).catch(() => false));
    check(audio, name + ': voice clips are available offline');
    check(errors.length === 0, name + ': no errors in the page: ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? fail.length + ' FAILED' : 'All checks passed');
  process.exit(fail.length ? 1 : 0);
})();
