// Spilltest i en iPad-lignende nettleser: tegner en fisk, fyller den, slipper den ut,
// mater, drar pynt inn, sjekker at alt lagres og at spillet virker uten nett.
// Bruk: node tools/test.js   (skjermbilder havner i tools/out/)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');

(async () => {
  const out = path.join(__dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  const srv = await serve(8132);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const checks = {};
  const base = 'http://localhost:8132/';

  await page.goto(base);
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0);
  await page.waitForTimeout(2500);
  checks.seeded = await page.evaluate(() => TA.S.creatures.length);
  await page.screenshot({ path: path.join(out, '01-akvarium.png') });

  // mat: trykk kort i vannet
  const spot = await page.evaluate(() => {
    for (let y = 200; y < 600; y += 40) for (let x = 100; x < 1000; x += 40)
      if (TA.S.creatures.every((c) => Math.abs(c.x - x) > c.w && Math.abs(c.y - y) > c.h)) return [x, y];
    return [590, 250];
  });
  await page.mouse.click(spot[0], spot[1]);
  checks.food = await page.evaluate(() => TA.S.food.length);

  // tegn en fisk
  await page.click('#btnDraw', { force: true });
  await page.waitForTimeout(300);
  const box = await page.locator('#ink').boundingBox();
  const P = (u, v) => [box.x + box.width * u, box.y + box.height * v];
  await page.mouse.move(...P(0.3, 0.5)); await page.mouse.down();
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; await page.mouse.move(...P(0.55 + Math.cos(a) * 0.25, 0.5 + Math.sin(a) * 0.22)); }
  await page.mouse.up();
  await page.click('[data-tool=fill]');
  await page.click('.swatch:nth-child(6)');
  await page.click('[data-tool=fill]');
  await page.mouse.click(...P(0.55, 0.36));
  checks.fillOutsideIgnored = await page.evaluate(() => TA.D.undo.length);
  await page.mouse.click(...P(0.03, 0.05)); // utenfor fisken: skal ikke fylle hele arket
  checks.fillOutsideIgnored = (await page.evaluate(() => TA.D.undo.length)) === checks.fillOutsideIgnored;
  await page.click('[data-tool=eye]');
  await page.mouse.click(...P(0.7, 0.42));
  await page.click('.kind:nth-child(1)');
  await page.screenshot({ path: path.join(out, '02-tegnebord.png') });
  await page.waitForTimeout(300);
  await page.click('#btnDone', { force: true });
  await page.waitForTimeout(400);
  checks.afterRelease = await page.evaluate(() => TA.S.creatures.length);
  await page.screenshot({ path: path.join(out, '03-slipper-ut.png') });
  await page.waitForTimeout(2500);

  // pynt: dra et slott fra hylla ned på sanden
  await page.click('#btnDecor');
  const item = await page.locator('.titem[data-type=castle]').boundingBox();
  await page.mouse.move(item.x + 30, item.y + 30); await page.mouse.down();
  await page.mouse.move(300, 500, { steps: 8 }); await page.mouse.up();
  await page.click('#btnDecor');
  checks.decor = await page.evaluate(() => TA.S.decor.length);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '04-med-ny-fisk.png') });

  await page.evaluate(() => TA.save());
  await page.reload();
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0);
  await page.waitForTimeout(500);
  checks.persisted = await page.evaluate(() => [TA.S.creatures.length, TA.S.decor.length]);

  // natt
  await page.click('#btnNight');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '05-natt.png') });
  await page.click('#btnNight');

  // offline
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(800);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0, null, { timeout: 5000 }).catch(() => {});
  checks.offline = await page.evaluate(() => !!window.TA && TA.S.creatures.length);
  await ctx.setOffline(false);

  // stående iPad
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, '06-staaende.png') });
  await page.click('#btnDraw', { force: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '07-tegnebord-staaende.png') });

  console.log(checks, errors);
  const ok = checks.seeded === 4 && checks.food > 0 && checks.afterRelease === 5 && checks.fillOutsideIgnored &&
    checks.decor === 5 && checks.persisted[0] === 5 && checks.persisted[1] === 5 && checks.offline === 5 && !errors.length;
  console.log(ok ? 'ALL CHECKS PASSED' : 'CHECKS FAILED');
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
