// Automatisk test av Tegnestua: prøver alle fem tegnespillene og «Mine tegninger» på tre skjermstørrelser,
// sjekker at ingenting feiler, at tegninger lagres, og at alt virker uten nett.
// Bruk: node tools/test.js [mappe-for-skjermbilder]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } };

(async () => {
  // Alle filene i sw.js må finnes, alle skript må være med, og phrases.json må stemme med data.js.
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const f of fs.readdirSync(path.join(root, 'js'))) check(listed.includes('js/' + f), 'sw.js misses js/' + f);
  const TS = require('../js/data.js');
  check(JSON.stringify(TS.PHRASES) === JSON.stringify(require('./phrases.json')), 'tools/phrases.json differs from TS.PHRASES');
  for (const f of fs.readdirSync(path.join(root, 'voice'))) check(listed.includes('voice/' + f), 'sw.js misses voice/' + f);
  for (const k of TS.VOICE_FILES) check(listed.includes('voice/' + k + '.mp3'), 'sw.js misses voice/' + k + '.mp3');

  const srv = await serve(8152);
  const browser = await chromium.launch();
  const sizes = [['ipad-land', 1180, 820], ['phone-port', 390, 844], ['phone-land', 844, 390]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow', hasTouch: false });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8152/index.html');
    await page.evaluate(() => navigator.serviceWorker.ready);
    const wait = (ms) => page.waitForTimeout(ms);
    const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${name}-${n}.png` }); };
    const click = (sel) => page.click(sel, { force: true });
    const stage = () => page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const paper = () => page.evaluate(() => { const r = document.querySelector('.paper').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    // en bølgestrek rundt (fx, fy) på arket, r = halv bredde som del av arket
    const scribble = async (fx, fy, r) => {
      const b = await paper(), cx = b.x + b.w * fx, cy = b.y + b.h * fy, rr = Math.min(b.w, b.h) * r;
      await page.mouse.move(cx - rr, cy); await page.mouse.down();
      for (let i = 1; i <= 16; i++) await page.mouse.move(cx - rr + 2 * rr * i / 16, cy + Math.sin(i / 16 * 12.6) * rr * 0.5);
      await page.mouse.up();
    };
    // andel piksler med farge i en rute av et lerret (deler av bredde/høyde)
    const ink = (sel, x0, y0, x1, y1) => page.evaluate(([sel, x0, y0, x1, y1]) => {
      const cv = document.querySelector(sel), W = cv.width, H = cv.height;
      const d = cv.getContext('2d').getImageData(Math.floor(x0 * W), Math.floor(y0 * H), Math.max(1, Math.floor((x1 - x0) * W)), Math.max(1, Math.floor((y1 - y0) * H))).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 30) n++;
      return n / (d.length / 4);
    }, [sel, x0, y0, x1, y1]);
    const inside = async () => check(await page.evaluate(() => {
      const W = innerWidth, H = innerHeight;
      return [...document.querySelectorAll('#work .tb, #work .sw')].every((b) => { const r = b.getBoundingClientRect(); return r.width === 0 || (r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1); });
    }), name + ': a button is outside the screen in ' + await page.evaluate(() => TS.app.mode));

    check(await page.locator('.card').count() === 6, name + ': six cards on the front page');
    await shot('0-home');

    // ----- Tegn fritt -----
    await click('.card[data-mode=fritt]'); await wait(150); await inside();
    const P = () => page.evaluate(() => { const p = TS.modes.fritt.paper; return { marks: p.marks, undo: p.undoStack.length }; });
    await scribble(0.3, 0.3, 0.15);
    check((await P()).marks === 1 && await ink('.paper canvas', 0.1, 0.1, 0.5, 0.5) > 0.005, name + ': free drawing leaves a stroke');
    await click('[aria-label=Angre]');
    check((await P()).marks === 0 && await ink('.paper canvas', 0, 0, 1, 1) === 0, name + ': undo removes the stroke');
    await click('.tb.save'); await wait(100);
    check(await page.evaluate(() => TS.gallery.load().length) === 0, name + ': an empty sheet is not saved');
    await scribble(0.3, 0.3, 0.15);
    await click('.sw:nth-child(13)'); await click('[aria-label=Tykk]'); await scribble(0.6, 0.55, 0.2);
    await click('[aria-label=Glitter]'); await click('.sw:nth-child(7)'); await scribble(0.35, 0.75, 0.15);
    await click('[aria-label=Stempel]'); await wait(80);
    check(await page.locator('.popup button').count() === 12, name + ': stamp chooser opens');
    await click('.popup button:nth-child(4)');
    const before = await ink('.paper canvas', 0.6, 0.05, 0.95, 0.4);
    await scribble(0.78, 0.2, 0.12);
    check(await ink('.paper canvas', 0.6, 0.05, 0.95, 0.4) > before + 0.01, name + ': stamps are drawn');
    await click('[aria-label=Viskelær]'); await scribble(0.3, 0.3, 0.15);
    await shot('1-fritt');
    await click('[aria-label="Nytt ark"]');
    check(await ink('.paper canvas', 0, 0, 1, 1) === 0, name + ': new sheet is blank');
    await click('[aria-label=Angre]');
    check(await ink('.paper canvas', 0, 0, 1, 1) > 0.01, name + ': undo brings the drawing back after new sheet');
    await click('.tb.save'); await wait(200);
    check(await page.evaluate(() => TS.gallery.load().length) === 1, name + ': free drawing saved');
    await click('[aria-label=Hjem]');
    await click('.card[data-mode=fritt]'); await wait(100);
    check(await ink('.paper canvas', 0, 0, 1, 1) > 0.01, name + ': the drawing is still there after a visit to the front page');
    check(await page.evaluate(() => TS.VOICE_FILES.every((k) => TS.audio.hasVoice(k))), name + ': all voice clips are loaded');
    await click('[aria-label=Hjem]');

    // ----- Trylletegning -----
    await click('.card[data-mode=tryll]'); await wait(150); await inside();
    await scribble(0.25, 0.3, 0.08);
    check(await ink('.paper canvas', 0.1, 0.1, 0.45, 0.5) > 0.002 && await ink('.paper canvas', 0.55, 0.1, 0.9, 0.5) > 0.002, name + ': mirror drawing appears on both sides');
    await click('[aria-label=Snøkrystall]'); await scribble(0.5, 0.25, 0.06);
    check(await ink('.paper canvas', 0.3, 0.6, 0.7, 0.95) > 0.002, name + ': snowflake drawing appears on the opposite side');
    await shot('2-tryll');
    await click('.tb.save'); await wait(200);
    check(await page.evaluate(() => TS.gallery.load().length) === 2, name + ': magic drawing saved');
    await click('[aria-label=Hjem]');

    // ----- Fargelegg -----
    await click('.card[data-mode=farge]'); await wait(200);
    check(await page.locator('.picker button').count() === await page.evaluate(() => TS.PICTURES.length), name + ': picture chooser shows all pictures');
    await shot('3-picker');
    await click('.picker button[data-pic=hus]'); await wait(150); await inside();
    const D = async (x, y) => { const b = await paper(); return [b.x + b.w * x / 1000, b.y + b.h * y / 1000]; };
    const rgba = (x, y) => page.evaluate(([x, y]) => { const cv = document.querySelector('.paper canvas'); return [...cv.getContext('2d').getImageData(Math.round(x * cv.width / 1000), Math.round(y * cv.height / 1000), 1, 1).data]; }, [x, y]);
    await page.mouse.click(...await D(480, 330));                         // taket blir rødt
    let px = await rgba(480, 330);
    check(px[0] > 200 && px[1] < 100 && px[3] === 255, name + ': tapping the roof fills it');
    check((await rgba(480, 600))[3] === 0 && (await rgba(600, 100))[3] === 0, name + ': the fill stays inside the roof');
    await click('.sw:nth-child(5)');                                        // tegn vilt fra trekrona
    await page.mouse.move(...await D(125, 420)); await page.mouse.down();
    for (let i = 0; i < 24; i++) await page.mouse.move(...await D(130 + Math.cos(i) * 260, 430 + Math.sin(i * 1.3) * 260));
    await page.mouse.up();
    check((await rgba(125, 420))[3] === 255, name + ': drawing colours the tree');
    check((await rgba(300, 300))[3] === 0 && (await rgba(60, 250))[3] === 0, name + ': the brush stays inside the tree');
    px = await rgba(480, 330); check(px[0] > 200 && px[1] < 100, name + ': the brush does not paint over the roof');
    await click('[aria-label=Angre]');
    check((await rgba(125, 420))[3] === 0 && (await rgba(480, 330))[3] === 255, name + ': undo removes only the last step');
    await click('.sw:nth-child(13)'); await page.mouse.click(...await D(400, 700));
    await shot('4-farge');
    // fyll alle feltene: da blir bildet ferdig
    await page.evaluate(() => { const m = TS.colorMode, s = m.state[m.pic.id]; for (let r = 1; r < m.pic.regions.length - 1; r++) s.ops.push({ t: 'f', r, color: '#55C8F5', hue: 0 }); });
    await page.mouse.click(...await D(632, 540)); await wait(400);
    check(await page.evaluate(() => TS.colorMode.state.hus.done), name + ': the picture is finished when every field is coloured');
    await click('.tb.save'); await wait(200);
    check(await page.evaluate(() => TS.gallery.load().length) === 3, name + ': coloured picture saved');
    for (const id of await page.evaluate(() => TS.PICTURES.map((p) => p.id))) { await page.evaluate((id) => TS.colorMode.open(id), id); await page.mouse.click(...await D(500, 500)); }
    await click('[aria-label=Hjem]');

    // ----- Prikk til prikk -----
    await click('.card[data-mode=prikk]'); await wait(150); await inside();
    const dots = await page.evaluate(() => TS.DOTS.map((d) => d.pts.length));
    for (let k = 0; k < dots.length; k++) {
      check(await page.evaluate(() => TS.dotsMode.state.idx) === k, name + ': dot figure ' + k + ' is shown');
      const pos = (i) => page.evaluate((i) => TS.dotsMode.screenPos(i), i);
      if (dots[k] > 2) { const p = await pos(2); await page.mouse.click(p.x, p.y); check(await page.evaluate(() => TS.dotsMode.state.next) === 0, name + ': a wrong dot does nothing'); }
      // de første to med trykk, resten ved å dra fingeren fra prikk til prikk
      for (let i = 0; i < 2; i++) { const p = await pos(i); await page.mouse.click(p.x, p.y); }
      if (k === 3) await shot('5-prikk');
      const p1 = await pos(1); await page.mouse.move(p1.x, p1.y); await page.mouse.down();
      for (let i = 2; i < dots[k]; i++) { const p = await pos(i); await page.mouse.move(p.x, p.y, { steps: 4 }); }
      await page.mouse.up();
      check(await page.evaluate(() => TS.dotsMode.state.done), name + ': dot figure ' + k + ' finished');
      if (k === 3) { await wait(900); await shot('6-prikk-ferdig'); }
      await click('[aria-label="Neste figur"]');
    }
    await click('[aria-label=Hjem]');

    // ----- Levende tegning -----
    await click('.card[data-mode=levende]'); await wait(200); await inside();
    check(await page.locator('.add').count() === 3, name + ': three draw buttons in the world');
    await click('.add[data-zone=sky]'); await wait(150); await inside();
    await click('.tb.save'); await wait(100);
    check(await page.evaluate(() => !!TS.aliveMode.pad), name + ': an empty drawing does not come alive');
    await click('[aria-label="Tilbake uten å lagre"]');
    for (const z of ['sky', 'land', 'sea']) {
      await click(`.add[data-zone=${z}]`); await wait(150);
      await click(`.sw:nth-child(${z === 'sky' ? 2 : z === 'land' ? 1 : 7})`);
      await scribble(0.5, 0.5, 0.25); await click('.sw:nth-child(11)'); await scribble(0.62, 0.42, 0.03);
      if (z === 'sea') await shot('7-blokk');
      await click('.tb.save'); await wait(300);
    }
    check(await page.evaluate(() => TS.aliveMode.creatures.length) === 3, name + ': three drawings are alive');
    const x0 = await page.evaluate(() => TS.aliveMode.creatures.map((k) => k.x));
    await wait(1200);
    check(await page.evaluate((x0) => TS.aliveMode.creatures.every((k, i) => Math.abs(k.x - x0[i]) > 0.01), x0), name + ': the drawings move');
    await shot('8-levende');
    await click('[aria-label=Hjem]');
    await page.reload(); await wait(300);
    await click('.card[data-mode=levende]'); await wait(300);
    check(await page.evaluate(() => TS.aliveMode.creatures.length) === 3, name + ': living drawings are remembered');
    await click('[aria-label="Ta bort tegninger"]');
    const s = await stage();
    for (let y = 0.05; y < 1 && await page.evaluate(() => TS.aliveMode.creatures.length) === 3; y += 0.03) {
      const xs = await page.evaluate(() => TS.aliveMode.creatures.map((k) => k.x));
      for (const fx of xs) await page.mouse.click(s.x + s.w * fx, s.y + s.h * y);
    }
    check(await page.evaluate(() => TS.aliveMode.creatures.length) < 3, name + ': a living drawing can be removed');
    await click('[aria-label=Hjem]');

    // ----- Mine tegninger -----
    await click('.card[data-mode=galleri]'); await wait(200);
    check(await page.locator('.thumb').count() === 3, name + ': the gallery shows three drawings');
    await shot('9-galleri');
    await page.click('.thumb'); await wait(100);
    await click('[aria-label=Slett]'); await wait(100);
    check(await page.evaluate(() => TS.gallery.load().length) === 3, name + ': one tap on the bin deletes nothing');
    await click('[aria-label=Slett]'); await wait(100);
    check(await page.evaluate(() => TS.gallery.load().length) === 2 && await page.locator('.thumb').count() === 2, name + ': two taps delete the drawing');

    // ----- Snu skjermen og uten nett -----
    await click('[aria-label=Hjem]'); await click('.card[data-mode=fritt]');
    await page.setViewportSize({ width: h, height: w }); await wait(300); await inside();
    await scribble(0.5, 0.5, 0.2);
    await page.setViewportSize({ width: w, height: h }); await wait(300);
    await ctx.setOffline(true);
    await page.reload(); await wait(400);
    check(await page.locator('.card').count() === 6, name + ': works offline');
    await click('.card[data-mode=farge]'); await wait(200);
    check(await page.locator('.picker button').count() > 5, name + ': colouring works offline');
    check(errors.length === 0, name + ': errors: ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? fail.length + ' CHECKS FAILED' : 'ALL CHECKS PASSED');
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
