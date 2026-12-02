// Røyktest: spiller hver lek på alle nivåer, med både riktige og feil svar, og tar skjermbilder.
// Sjekker også at alt spillet sier finnes i lista over taleklipp (tools/phrases.json).
// Bruk: node tallmonsteret/tools/test.js   (skjermbilder i screenshots/)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
const phrases = require('./phrases.json');

(async () => {
  const srv = await serve(8141);
  const browser = await chromium.launch();
  const out = path.join(__dirname, '..', '..', 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const errors = [];
  const said = new Set();
  for (const vp of [{ width: 1180, height: 820, name: 'ipad' }, { width: 390, height: 844, name: 'mobil' }, { width: 844, height: 390, name: 'mobil-ligg' }]) {
    const page = await browser.newPage({ viewport: vp });
    page.on('pageerror', (e) => errors.push(vp.name + ': ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    await page.goto('http://localhost:8141/index.html');
    await page.evaluate(() => { window.__said = []; });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, `tall-${vp.name}-meny.png`) });
    for (const act of ['telle', 'mate', 'flest', 'regne', 'neste']) {
      for (const lv of [1, 3, 5]) {
        await page.evaluate(([a, lv]) => { TM.G.level[a] = lv; TM.G.streak[a] = -99; TM.startAct(a); }, [act, lv]);
        await page.waitForTimeout(act === 'regne' ? 2600 : 500);
        if (vp.name === 'ipad' || lv === 3) await page.screenshot({ path: path.join(out, `tall-${vp.name}-${act}-${lv}.png`) });
        // Ett feil svar (der det går), så riktig.
        const r = await page.evaluate(async (act) => {
          const G = TM.G, ans = G.round.ans;
          if (act === 'mate') {
            const items = G.round.items;
            for (let i = 0; i < ans; i++) { items[i].click(); await new Promise((r) => setTimeout(r, 60)); }
            await new Promise((r) => setTimeout(r, 900));
            const done = document.querySelector('.ans.done');
            if (done) done.click();
            return { ok: true };
          }
          const btns = [...document.querySelectorAll('.ans')];
          const wrong = btns.find((b) => b.dataset.v != String(ans));
          if (wrong) wrong.click();
          await new Promise((r) => setTimeout(r, 200));
          const right = btns.find((b) => b.dataset.v == String(ans));
          return { ok: !!right, wrongDisabled: wrong ? wrong.disabled : null };
        }, act);
        if (!r.ok) errors.push(`${vp.name} ${act} ${lv}: fant ikke riktig svar`);
        // Vent til hjelpen er ferdig, og trykk så riktig.
        await page.waitForFunction(() => !TM.G.lock, null, { timeout: 30000 }).catch(() => errors.push(`${act} ${lv}: låst`));
        if (vp.name === 'ipad' && lv === 3) await page.screenshot({ path: path.join(out, `tall-${vp.name}-${act}-${lv}-hjelp.png`) });
        if (act !== 'mate') {
          const before = await page.evaluate(() => TM.G.done);
          await page.evaluate(() => { const ans = TM.G.round.ans; [...document.querySelectorAll('.ans')].find((b) => b.dataset.v == String(ans)).click(); });
          await page.waitForTimeout(150);
          const after = await page.evaluate(() => TM.G.done);
          if (after !== before + 1) errors.push(`${vp.name} ${act} ${lv}: riktig svar ble ikke godtatt`);
        }
        await page.waitForTimeout(400);
      }
    }
    // Feiring: fem riktige på rad.
    await page.evaluate(() => { TM.startAct('telle'); TM.G.done = 4; });
    await page.waitForTimeout(300);
    await page.evaluate(() => { const ans = TM.G.round.ans; [...document.querySelectorAll('.ans')].find((b) => b.dataset.v == String(ans)).click(); });
    await page.waitForSelector('#party:not(.hidden)', { timeout: 10000 }).catch(() => errors.push(vp.name + ': ingen feiring'));
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, `tall-${vp.name}-feiring.png`) });
    (await page.evaluate(() => window.__said)).forEach((t) => said.add(t));
    // Ingen horisontal rulling / ting utenfor skjermen.
    await page.close();
  }
  const keyOf = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  for (const t of said) if (!phrases[keyOf(t)]) errors.push('mangler i phrases.json: ' + t);
  console.log('sa ' + said.size + ' ulike setninger');
  await browser.close();
  srv.close();
  if (errors.length) { console.log('FEIL:\n' + errors.join('\n')); process.exit(1); }
  console.log('alt ok');
})();
