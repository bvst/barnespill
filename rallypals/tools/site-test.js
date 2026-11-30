// Whole-site check: the front page lists every game, each game installs its
// offline cache side by side, and each still starts with the network switched off.
// Usage: node rallypals/tools/site-test.js
const { chromium } = require('playwright');
const path = require('path');
const serve = require('./serve');

(async () => {
  const srv = await serve(8125, path.join(__dirname, '..', '..'));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const base = 'http://localhost:8125/';

  // an old service worker at the site root (like the earlier deploy) must retire itself
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
  await page.waitForTimeout(1500);
  const rootRegs = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);

  await page.goto(base);
  const links = await page.$$eval('a.game', (as) => as.map((a) => a.getAttribute('href')));
  for (const g of ['dyrelopet/', 'rallypals/', 'dyrepasseren/', 'togbyggeren/', 'labyrint/', 'finnfeil/', 'byggeplassen/', 'tegneakvariet/', 'togreisen/']) {
    await page.goto(base + g);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(1000);
  }
  const caches = await page.evaluate(() => caches.keys());
  await ctx.setOffline(true);
  const offline = {};
  for (const g of ['dyrelopet/', 'rallypals/', 'dyrepasseren/', 'togbyggeren/', 'labyrint/', 'finnfeil/', 'byggeplassen/', 'tegneakvariet/', 'togreisen/']) {
    await page.goto(base + g);
    await page.waitForTimeout(800);
    offline[g] = await page.evaluate(() => document.body && document.body.innerText.length > 0 && document.scripts.length > 0);
  }
  await page.goto(base + 'rallypals/');
  await page.waitForTimeout(500);
  const rallyOk = await page.evaluate(() => typeof RG !== 'undefined' && !!RG.Race);
  console.log({ rootRegsAfterRetire: rootRegs, links, caches, offline, rallyOk, errors });
  const ok = rootRegs === 0 && links.includes('rallypals/') && links.includes('dyrelopet/') && links.includes('dyrepasseren/') && links.includes('togbyggeren/') && links.includes('labyrint/') && links.includes('finnfeil/') && links.includes('byggeplassen/') && links.includes('tegneakvariet/') && links.includes('togreisen/') &&
    caches.some((c) => c.startsWith('dyrelopet-')) && caches.some((c) => c.startsWith('rallypals-app-')) && caches.some((c) => c.startsWith('dyrepasseren-')) && caches.some((c) => c.startsWith('togbyggeren-')) && caches.some((c) => c.startsWith('labyrint-')) && caches.some((c) => c.startsWith('finnfeil-')) && caches.some((c) => c.startsWith('byggeplassen-')) && caches.some((c) => c.startsWith('tegneakvariet-')) && caches.some((c) => c.startsWith('togreisen-')) &&
    offline['dyrelopet/'] && offline['rallypals/'] && offline['dyrepasseren/'] && offline['togbyggeren/'] && offline['labyrint/'] && offline['finnfeil/'] && offline['byggeplassen/'] && offline['tegneakvariet/'] && offline['togreisen/'] && rallyOk && !errors.length;
  console.log(ok ? 'SITE CHECKS PASSED' : 'SITE CHECKS FAILED');
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
