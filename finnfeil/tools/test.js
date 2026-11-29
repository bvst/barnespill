// Spiller gjennom alle 100 bildene ved å trykke på feilene, sjekker at Start fortsetter der man slapp,
// og at spillet virker offline. (tools/check-levels.js sjekker at hver feil faktisk synes.)
// Bruk: node finnfeil/tools/test.js
const { chromium, devices } = require('playwright');
const path = require('path');
const serve = require('./serve');

async function tapLogical(page, k, x, y) {
  const box = await page.locator(k ? '#picB' : '#picA').boundingBox();
  await page.mouse.click(box.x + x / 400 * box.width, box.y + y / 300 * box.height);
}

(async () => {
  const srv = await serve(8133, path.join(__dirname, '..'));
  const browser = await chromium.launch();
  const problems = [];
  for (const [label, opts] of [['landscape', { viewport: { width: 1024, height: 640 } }], ['phone-portrait', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...opts, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push(label + ': ' + e.message));
    await page.goto('http://localhost:8133/');
    const n = label === 'landscape' ? 100 : 3;
    await page.click('#startBtn');
    for (let i = 1; i <= n; i++) {
      const lvl = await page.evaluate(() => FFTEST.st.level);
      if (lvl !== i) problems.push(`${label}: expected picture ${i}, got ${lvl}`);
      const diffs = await page.evaluate(() => FFTEST.st.diffs.map((d) => d.hit));
      if (diffs.length !== 5) problems.push(`${label} picture ${i}: ${diffs.length} differences`);
      await tapLogical(page, 0, 2, 2); // bom i et hjørne teller ikke
      for (let j = 0; j < diffs.length; j++) {
        await page.waitForTimeout(40);
        await tapLogical(page, j % 2, diffs[j][0], diffs[j][1]);
      }
      const found = await page.evaluate(() => FFTEST.st.found.size);
      if (found !== 5) problems.push(`${label} picture ${i}: found ${found}/5`);
      await page.waitForSelector('#win:not(.hidden)', { timeout: 3000 }).catch(() => problems.push(`${label} picture ${i}: no win screen`));
      if (label === 'phone-portrait' && i === 1) await page.screenshot({ path: path.join(__dirname, '..', '..', 'screenshots', 'finnfeil-win.png') }).catch(() => {});
      if (i < n) await page.click('#nextBtn');
    }
    await page.click('#menuBtn');
    const saved = await page.evaluate(() => FFTEST.store.get('level', 1));
    const expect = n === 100 ? 1 : n + 1;
    if (saved !== expect) problems.push(`${label}: saved picture ${saved}, expected ${expect}`);
    // etter omstart skal Start fortsette der man slapp
    await page.reload();
    await page.click('#startBtn');
    if ((await page.evaluate(() => FFTEST.st.level)) !== expect) problems.push(label + ': Start did not continue at the saved picture');
    await page.click('#backBtn');
    // hint
    await page.click('#startBtn');
    await page.click('#hintBtn');
    if (!(await page.evaluate(() => !!FFTEST.st.hint))) problems.push(label + ': hint did not show');
    // offline
    await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await page.waitForTimeout(800);
    await ctx.setOffline(true);
    await page.reload();
    const offlineOk = await page.evaluate(() => !!document.getElementById('startBtn') && typeof FF.level === 'function');
    if (!offlineOk) problems.push(label + ': offline reload failed');
    await ctx.close();
  }
  console.log(problems.length ? problems.join('\n') + '\nTESTS FAILED' : 'ALL TESTS PASSED');
  await browser.close(); srv.close();
  process.exit(problems.length ? 1 : 0);
})();
