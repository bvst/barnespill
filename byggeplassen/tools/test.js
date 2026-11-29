// Spiller gjennom et helt bygg automatisk og tar skjermbilder underveis.
// Bruk: node tools/test.js [hus|hoyhus|lave] [utmappe]
const { chromium } = require('playwright');
const path = require('path');
const type = process.argv[2] || 'hus';
const out = process.argv[3] || path.join(require('os').tmpdir(), 'byggeplassen-shots');
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 620 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${type}-00-menu.png` });
  await page.evaluate(() => { BP.start(); BP.S.speed = 4; });
  let n = 1, lastStage = 'x', shots = 0, t0 = Date.now();
  const snap = async (name) => page.screenshot({ path: `${out}/${type}-${String(n++).padStart(2, '0')}-${name}.png` });
  const want = new Set([1.5, 4, 9, 14]);
  let tick = 0;
  while (Date.now() - t0 < 120000) {
    const st = await page.evaluate(() => ({
      stage: BP.S.stage, await: BP.S.await && BP.S.await.target,
      choose: !document.getElementById('choose').classList.contains('hidden'),
      palette: !document.getElementById('palette').classList.contains('hidden'),
      ok: !document.getElementById('paintOk').classList.contains('hidden'),
      done: !document.getElementById('done').classList.contains('hidden'),
      hint: document.getElementById('hint').textContent, street: BP.S.street.length
    }));
    tick++;
    if (st.stage !== lastStage) { lastStage = st.stage; await page.waitForTimeout(200); await snap('stage-' + st.stage); }
    if (st.choose) { if (tick % 3 === 0) await snap('choose'); await page.evaluate(t => BP.choose(t), type); }
    else if (st.done) { await snap('done'); break; }
    else if (st.palette) { if (!st.ok) await page.evaluate(() => BP.choose('#3E80DA')); else { await page.waitForTimeout(400); await snap('painted'); await page.evaluate(() => BP.choose('ok')); } }
    else if (st.await === 'slot') { await page.evaluate(() => BP.slot()); }
    else if (st.await) { await page.evaluate(() => BP.tap()); }
    if (tick % 12 === 0) await snap('t');
    await page.waitForTimeout(250);
  }
  console.log('errors:', errors);
  console.log('time', (Date.now() - t0) / 1000);
  await browser.close();
})();
