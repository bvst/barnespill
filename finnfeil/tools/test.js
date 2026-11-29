// Spiller gjennom alle bildene ved å trykke på feilene, og sjekker at spillet virker offline.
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
    const n = await page.evaluate(() => FFTEST.scenes.length);
    // hver runde må alltid få fem feil som ikke overlapper
    const short = await page.evaluate(() => FFTEST.scenes.filter((s) => { for (let i = 0; i < 200; i++) if (FFTEST.pickDiffs(s).length < 5) return true; return false; }).map((s) => s.id));
    if (short.length) problems.push('too few non-overlapping differences: ' + short);
    for (let i = 0; i < n; i++) {
      await page.locator('.scene').nth(i).click();
      const diffs = await page.evaluate(() => FFTEST.st.diffs.map((d) => d.hit));
      // et bom-trykk midt i et tomt hjørne skal ikke telle
      await tapLogical(page, 0, 2, 2);
      for (let j = 0; j < diffs.length; j++) {
        await page.waitForTimeout(60);
        await tapLogical(page, j % 2, diffs[j][0], diffs[j][1]);
      }
      const found = await page.evaluate(() => FFTEST.st.found.size);
      if (found !== 5) problems.push(`${label} scene ${i}: found ${found}/5`);
      await page.waitForSelector('#win:not(.hidden)', { timeout: 3000 }).catch(() => problems.push(`${label} scene ${i}: no win screen`));
      if (label === 'phone-portrait' && i === 0) await page.screenshot({ path: path.join(__dirname, '..', '..', 'screenshots', 'finnfeil-win.png') }).catch(() => {});
      await page.click('#menuBtn');
    }
    const stars = await page.locator('.scene .done').count();
    if (stars !== n) problems.push(`${label}: ${stars}/${n} scenes marked done`);
    // hint
    await page.locator('.scene').first().click();
    await page.click('#hintBtn');
    if (!(await page.evaluate(() => !!FFTEST.st.hint))) problems.push(label + ': hint did not show');
    // offline
    await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await page.waitForTimeout(800);
    await ctx.setOffline(true);
    await page.reload();
    const offlineOk = await page.evaluate(() => document.querySelectorAll('.scene').length);
    if (offlineOk !== n) problems.push(label + ': offline reload failed');
    await ctx.close();
  }
  console.log(problems.length ? problems.join('\n') + '\nTESTS FAILED' : 'ALL TESTS PASSED');
  await browser.close(); srv.close();
  process.exit(problems.length ? 1 : 0);
})();
