// Røyktest: skriver alle bokstavene (store og små), spiller alle lekene og tar skjermbilder.
// Sjekker at hver bokstav kan fullføres ved å følge strekene, at fingeren som går feil vei ikke teller,
// og at alt spillet sier finnes i lista over taleklipp (tools/phrases.json).
// Bruk: node skriveleken/tools/test.js   (skjermbilder i screenshots/)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
const phrases = require('./phrases.json');

(async () => {
  const srv = await serve(8151);
  const browser = await chromium.launch();
  const out = path.join(__dirname, '..', '..', 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const errors = [];
  const said = new Set();
  const shot = (page, name) => page.screenshot({ path: path.join(out, 'skriv-' + name + '.png') });
  for (const vp of [{ width: 1180, height: 820, name: 'ipad' }, { width: 390, height: 844, name: 'mobil' }, { width: 844, height: 390, name: 'mobil-ligg' }]) {
    const page = await browser.newPage({ viewport: vp, hasTouch: true });
    page.on('pageerror', (e) => errors.push(vp.name + ': ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    await page.goto('http://localhost:8151/index.html');
    await page.evaluate(() => { window.__said = []; localStorage.clear(); });
    await page.waitForTimeout(300);
    await shot(page, vp.name + '-meny');

    // Alle bokstavene kan skrives ferdig, og å gå baklengs teller ikke.
    if (vp.name === 'ipad') {
      const r = await page.evaluate(() => {
        const bad = [];
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:500px';
        document.body.appendChild(host);
        for (const L of [...SL.ALPHA, ...SL.ALPHA.map((c) => c.toLowerCase())]) {
          host.innerHTML = '';
          let done = false;
          const g = SL.UPPER[L] || SL.LOWER[L];
          const tr = new SL.Tracer({ host, strokes: g.s, view: SL.letterView(L), lines: 'upper', lv: 5, onDone: () => { done = true; } });
          tr.autoTrace();
          if (!done) bad.push(L + ': ble ikke ferdig');
          // Baklengs: start ved slutten av første strek.
          host.innerHTML = '';
          const t2 = new SL.Tracer({ host, strokes: g.s, view: SL.letterView(L), lv: 5 });
          const st = t2.S[0];
          if (!st.dot) {
            t2.down(st.pts[st.pts.length - 1]);
            for (let i = st.pts.length - 1; i >= 0; i--) t2.move(st.pts[i]);
            t2.up();
            if (t2.si !== 0 || t2.p > st.pts.length * 0.6) bad.push(L + ': baklengs ble godtatt');
          }
        }
        host.remove();
        return bad;
      });
      errors.push(...r.map((x) => 'bokstav ' + x));
    }

    // Streker på alle nivåer.
    for (const lv of [1, 2, 3, 4, 5]) {
      await page.evaluate((lv) => { SL.G.level.streker = lv; SL.G.recent = []; SL.startAct('streker'); }, lv);
      await page.waitForTimeout(300);
      if (vp.name === 'ipad' || lv === 3) await shot(page, `${vp.name}-streker-${lv}`);
      await page.evaluate(() => SL.G.tracer.autoTrace());
      await page.waitForTimeout(100);
      if (await page.evaluate(() => SL.G.done) !== 1) errors.push(`${vp.name} streker ${lv}: ikke ferdig`);
    }
    // Ekte fingerbevegelse med musa: følg streken på nivå 1.
    await page.evaluate(() => { SL.G.level.streker = 1; SL.G.recent = ['down', 'up']; SL.startAct('streker'); });
    await page.waitForTimeout(300);
    const pts = await page.evaluate(() => {
      const tr = SL.G.tracer, m = tr.svg.getScreenCTM();
      return tr.S[0].pts.filter((_, i) => i % 3 === 0 || i === tr.S[0].pts.length - 1).map((p) => { const q = tr.svg.createSVGPoint(); q.x = p.x; q.y = p.y; const r = q.matrixTransform(m); return [r.x, r.y]; });
    });
    await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
    for (const [x, y] of pts) await page.mouse.move(x + 3, y - 2);
    await page.mouse.up();
    await page.waitForTimeout(100);
    if (await page.evaluate(() => !SL.G.tracer.finished)) errors.push(vp.name + ': mus fulgte ikke streken');

    // Bokstaver: store og små, med vising (demo) og ferdig.
    for (const kase of ['store', 'sma']) {
      await page.evaluate((k) => SL.openGrid(k), kase);
      await page.waitForTimeout(200);
      if (kase === 'store') await page.evaluate(() => { SL.G.letters.store = ['A', 'B']; SL.openGrid('store'); });
      await shot(page, `${vp.name}-${kase}-oversikt`);
      for (const [li, lv] of [[0, 1], [6, 3], [27, 5], [28, 2]]) {
        await page.evaluate(([k, li, lv]) => { SL.G.level[k] = lv; SL.G.li = li; SL.startAct(k); }, [kase, li, lv]);
        await page.waitForTimeout(lv <= 3 ? 1300 : 300);
        if (vp.name === 'ipad' || li === 6) await shot(page, `${vp.name}-${kase}-${li}-lv${lv}`);
        await page.evaluate(() => SL.G.tracer.autoTrace());
        await page.waitForTimeout(500);
        if (vp.name === 'ipad' && li === 0) await shot(page, `${vp.name}-${kase}-ferdig`);
        if (await page.evaluate(() => SL.G.done) !== 1) errors.push(`${vp.name} ${kase} ${li}: ikke ferdig`);
      }
    }

    // Ord.
    for (const lv of [1, 3, 5]) {
      await page.evaluate((lv) => { SL.G.level.ord = lv; SL.startAct('ord'); }, lv);
      await page.waitForTimeout(400);
      for (let i = 0; i < 6; i++) {
        await page.waitForFunction(() => SL.G.tracer || SL.G.done, null, { timeout: 10000 }).catch(() => {});
        if (i === 1) await shot(page, `${vp.name}-ord-${lv}`);
        const fin = await page.evaluate(() => { if (SL.G.done) return true; const t = SL.G.tracer; SL.G.tracer = null; t.autoTrace(); return false; });
        if (fin) break;
        await page.waitForTimeout(700);
      }
      if (await page.evaluate(() => SL.G.done) !== 1) errors.push(`${vp.name} ord ${lv}: ikke ferdig`);
    }

    // Navn: skriv inn, så skriv det.
    await page.evaluate(() => SL.startAct('navn'));
    await page.waitForTimeout(300);
    await shot(page, `${vp.name}-navn-spor`);
    await page.fill('#nameIn', 'Åse');
    await page.click('.nameform .ok');
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(600);
      if (i === 1) await shot(page, `${vp.name}-navn`);
      const fin = await page.evaluate(() => { if (SL.G.done) return true; const t = SL.G.tracer; if (t) { SL.G.tracer = null; t.autoTrace(); } return false; });
      if (fin) break;
    }
    await page.waitForSelector('#party:not(.hidden)', { timeout: 10000 }).catch(() => errors.push(vp.name + ': ingen feiring etter navn'));
    await page.waitForTimeout(700);
    await shot(page, `${vp.name}-feiring`);
    await page.evaluate(() => SL.closeParty());

    // Tavla.
    await page.evaluate(() => SL.openBoard());
    await page.waitForTimeout(200);
    const box = await page.locator('#chalk').boundingBox();
    await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down();
    for (let i = 0; i < 20; i++) await page.mouse.move(box.x + 40 + i * 12, box.y + 40 + Math.sin(i / 2) * 30);
    await page.mouse.up();
    await shot(page, `${vp.name}-tavle`);
    (await page.evaluate(() => window.__said)).forEach((t) => said.add(t));
    await page.close();
  }
  const keyOf = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  for (const t of said) if (!phrases[keyOf(t)]) errors.push('mangler i phrases.json: ' + t);
  console.log('sa ' + said.size + ' ulike setninger');
  await browser.close();
  srv.close();
  if (errors.length) { console.log('FEIL:\n' + errors.join('\n')); process.exit(1); }
  console.log('alt ok');
})();
