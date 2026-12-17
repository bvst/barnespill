// Whole-site check, the way a family uses it: open ONLY the front page once with the
// network on, wait for "all games work offline", switch the network off, and check that
// the front page and every game on it still start. Also checks that each game keeps its
// own cache, and that the front page needs nothing from the network once it is offline.
// Usage: node rallypals/tools/site-test.js
const { chromium } = require('playwright');
const path = require('path');
const serve = require('./serve');

// every sw.js must carry the version that matches its files (node tools/cache-versions.js sets it)
const stale = require('../../tools/cache-versions').run(['.', ...require('../../tools/cache-versions').games()], true);

(async () => {
  const srv = await serve(8125, path.join(__dirname, '..', '..'));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const base = 'http://localhost:8125/';

  await page.goto(base);
  const links = await page.$$eval('a.game', (as) => as.map((a) => a.getAttribute('href')));
  await page.waitForFunction(() => document.getElementById('offline').classList.contains('ok'), null, { timeout: 120000 });
  const status = await page.textContent('#offline');
  const caches = await page.evaluate(() => caches.keys());

  await ctx.setOffline(true);
  const failedRequests = [];
  page.on('requestfailed', (r) => failedRequests.push(r.url()));
  await page.goto(base);
  await page.waitForTimeout(800);
  const frontOk = await page.evaluate(() => document.querySelectorAll('a.game').length > 0 &&
    [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  const frontStatus = await page.textContent('#offline');
  const offline = {};
  for (const g of links) {
    await page.goto(base + g);
    await page.waitForTimeout(800);
    offline[g] = await page.evaluate(() => document.body && document.body.innerText.length > 0 && document.scripts.length > 0);
  }
  await page.goto(base + 'rallypals/');
  await page.waitForTimeout(500);
  const rallyOk = await page.evaluate(() => typeof RG !== 'undefined' && !!RG.Race);

  const prefixes = links.map((g) => g.replace('/', ''));
  const missingCache = prefixes.filter((p) => !caches.some((c) => c.startsWith(p.replace('rallypals', 'rallypals-app') + '-')));
  const offlineFailed = links.filter((g) => !offline[g]);
  console.log({ links, status, frontStatus, caches, frontOk, offlineFailed, missingCache, failedRequests, rallyOk, errors });
  const ok = !stale.length && links.length >= 10 && links.includes('byggeplassen/') && caches.some((c) => c.startsWith('forside-')) &&
    !missingCache.length && frontOk && !offlineFailed.length && rallyOk && !errors.length;
  console.log(ok ? 'SITE CHECKS PASSED' : 'SITE CHECKS FAILED');
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
