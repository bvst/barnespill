// Tester spillet i en ekte nettleser: alle nivåer, tegning, viskelær, angre,
// visk ut alt, fasit, og at spillet starter uten nett. Skjermbilder havner i screenshots/.
// Bruk: node tools/test.js
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const SHOTS = path.join(__dirname, '..', 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const inkCount = (page) => page.evaluate(() => {
  const c = document.getElementById('drawCanvas');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
  return n;
});

(async () => {
  const srv = await serve(8132);
  const browser = await chromium.launch();
  const fails = [];
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };

  for (const [label, opts] of [['ipad-liggende', { viewport: { width: 1180, height: 820 }, hasTouch: true }],
                               ['mobil-staende', devices['iPhone 13']],
                               ['mobil-liggende', devices['iPhone 13 landscape']]]) {
    const ctx = await browser.newContext({ ...opts, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://localhost:8132/');
    check(await page.isVisible('#levelDialog'), `${label}: nivåvalg vises ved start`);
    await page.screenshot({ path: path.join(SHOTS, `${label}-0-nivaa.png`) });

    for (let i = 0; i < 5; i++) {
      if (i) await page.click('#newBtn');
      await page.locator('.level').nth(i).click();
      const m = await page.evaluate(() => { const m = LAB.maze; return { cols: m.cols, rows: m.rows, len: LAB.solution(m).length, cells: m.open.every((v) => v > 0) }; });
      check(m.cells && m.len > 1, `${label}: nivå ${i + 1} gir ${m.cols}x${m.rows}, vei ${m.len} ruter`);
    }
    await page.click('#newBtn'); await page.locator('.level').nth(2).click();

    // tegn en strek
    const box = await page.locator('#drawCanvas').boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx - 100, cy); await page.mouse.down();
    for (let k = 0; k <= 20; k++) await page.mouse.move(cx - 100 + k * 10, cy + Math.sin(k / 3) * 40);
    await page.mouse.up();
    const ink1 = await inkCount(page);
    check(ink1 > 500, `${label}: tegning gir blekk (${ink1})`);
    await page.locator('.swatch').nth(1).click();
    await page.mouse.move(cx, cy - 80); await page.mouse.down(); await page.mouse.move(cx, cy + 80, { steps: 10 }); await page.mouse.up();
    await page.screenshot({ path: path.join(SHOTS, `${label}-1-tegnet.png`) });
    const inkBefore = await inkCount(page);

    // viskelær
    await page.click('#eraserBtn');
    await page.mouse.move(cx - 100, cy); await page.mouse.down(); await page.mouse.move(cx + 100, cy, { steps: 20 }); await page.mouse.up();
    const ink2 = await inkCount(page);
    check(ink2 < inkBefore - 300, `${label}: viskelær fjerner blekk (${inkBefore} -> ${ink2})`);
    await page.click('#undoBtn');
    const ink3 = await inkCount(page);
    check(ink3 > ink2, `${label}: angre bringer strek tilbake (${ink3})`);
    await page.click('#clearBtn');
    check(await inkCount(page) === 0, `${label}: visk ut alt tømmer arket`);
    await page.click('#undoBtn');
    check(await inkCount(page) === ink3, `${label}: angre etter visk ut alt`);
    await page.click('#solveBtn');
    await page.screenshot({ path: path.join(SHOTS, `${label}-2-fasit.png`) });
    await page.click('#solveBtn');
    check(!errors.length, `${label}: ingen JS-feil ${errors.join('; ')}`);

    // uten nett
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload();
    check(await page.evaluate(() => typeof LAB === 'object'), `${label}: virker uten nett`);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fails.length ? `${fails.length} FEIL` : 'ALLE TESTER OK');
  process.exit(fails.length ? 1 : 0);
})();
