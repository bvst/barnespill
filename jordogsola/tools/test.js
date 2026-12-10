// Røyktest: åpner alle lekene på tre skjermstørrelser, snurrer jorda, flytter den rundt sola,
// spiller fem runder «Lek og svar» og tar skjermbilder i screenshots/.
// Sjekker også at sola og tidene stemmer, og at alt spillet sier finnes i tools/phrases.json.
// Bruk: node jordogsola/tools/test.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
const phrases = require('./phrases.json');

(async () => {
  const srv = await serve(8161);
  const browser = await chromium.launch();
  const out = path.join(__dirname, '..', '..', 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const errors = [];
  const said = new Set();
  const shot = (page, name) => page.screenshot({ path: path.join(out, `jord-${name}.png`) });
  for (const vp of [{ width: 1180, height: 820, name: 'ipad' }, { width: 844, height: 390, name: 'mobil-ligg' }, { width: 390, height: 844, name: 'mobil' }]) {
    const page = await browser.newPage({ viewport: vp });
    page.on('pageerror', (e) => errors.push(vp.name + ': ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/sw\.js|404/.test(m.text())) errors.push(vp.name + ': ' + m.text()); });
    await page.goto('http://localhost:8161/index.html');
    await page.evaluate(() => { window.__said = []; });
    await page.waitForTimeout(600);
    await shot(page, `${vp.name}-meny`);
    await page.click('#heroCanvas');

    // Astronomien: middag i Oslo om sommeren og vinteren, midnattssol og mørketid i Tromsø.
    const sky = await page.evaluate(() => {
      const { local, dayGeom, rotForHour } = JS;
      const el = (d, place, h) => local(dayGeom(d), place, rotForHour(place, h)).el * 180 / Math.PI;
      return { osloSommer: el(172, 'sor', 12), osloVinter: el(355, 'sor', 12), tromsoMidnatt: el(172, 'nord', 0), tromsoVinter: el(355, 'nord', 12),
        lysOsloSommer: JS.lightHours(172, 'sor').filter(Boolean).length, lysOsloVinter: JS.lightHours(355, 'sor').filter(Boolean).length,
        hour: local(dayGeom(100), 'sor', rotForHour('sor', 15.5)).hour,
        thaiJuni: el(172, 'thai', 12), thaiDes: el(355, 'thai', 12), thaiApril: JS.noonEl(115, 'thai') * 180 / Math.PI,
        lysThaiJuni: JS.lightHours(172, 'thai').filter(Boolean).length, lysThaiDes: JS.lightHours(355, 'thai').filter(Boolean).length };
    });
    const near = (a, b, tol) => Math.abs(a - b) < tol;
    if (!near(sky.osloSommer, 53.5, 1) || !near(sky.osloVinter, 6.6, 1) || sky.tromsoMidnatt < 0 || sky.tromsoVinter > 0 ||
      !near(sky.lysOsloSommer, 19, 1.5) || !near(sky.lysOsloVinter, 6, 1.5) || !near(sky.hour, 15.5, 0.01) ||
      !near(sky.thaiJuni, 80.3, 1) || !near(sky.thaiDes, 52.8, 1) || sky.thaiApril < 89 || !near(sky.lysThaiJuni, 12, 1.1) || !near(sky.lysThaiDes, 12, 1.1)) errors.push('sola står feil: ' + JSON.stringify(sky));

    // Dag og natt
    await page.click('.act[data-act="dag"]');
    await page.waitForTimeout(500);
    const box = await page.$eval('#space', (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const L = await page.evaluate(() => JS.G.layout);
    const h0 = await page.evaluate(() => JS.local(JS.dayGeom(JS.G.d), JS.G.place, JS.G.rot).hour);
    await page.mouse.move(box.x + L.ex - 40, box.y + L.ey);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + L.ex - 40 + i * 8, box.y + L.ey);
    await page.mouse.up();
    await page.waitForTimeout(400);
    const h1 = await page.evaluate(() => JS.local(JS.dayGeom(JS.G.d), JS.G.place, JS.G.rot).hour);
    if (!(((h1 - h0 + 24) % 24) > 0.3 && ((h1 - h0 + 24) % 24) < 12)) errors.push(`${vp.name}: å dra mot høyre gjorde ikke klokka senere (${h0.toFixed(2)} → ${h1.toFixed(2)})`);
    for (const [season, place, h] of [['vinter', 'sor', 8], ['vinter', 'sor', 13], ['sommer', 'sor', 23], ['sommer', 'nord', 0.5], ['vinter', 'nord', 12], ['host', 'sor', 18]]) {
      await page.click(`[data-season="${season}"]`); await page.click(`[data-place="${place}"]`);
      await page.evaluate(([p, h]) => { JS.G.rot = JS.rotForHour(p, h); JS.G.vel = 0; }, [place, h]);
      await page.waitForTimeout(250);
      if (vp.name === 'ipad' || h === 0.5) await shot(page, `${vp.name}-dag-${season}-${place}-${h}`);
    }
    // Thailand: egne årstider og thailandsk flagg
    await page.click('[data-place="thai"]');
    for (const [season, h] of [['varm', 12], ['regn', 9], ['kjolig', 22]]) {
      await page.click(`[data-season="${season}"]`);
      await page.evaluate((h) => { JS.G.rot = JS.rotForHour('thai', h); JS.G.vel = 0; }, h);
      await page.waitForTimeout(250);
      if ((await page.evaluate(() => JS.thSeasonOf(JS.G.d))) !== season) errors.push(`${vp.name}: Thailand ${season} ble feil`);
      if (vp.name !== 'mobil-ligg' || season === 'regn') await shot(page, `${vp.name}-dag-thai-${season}-${h}`);
    }
    await page.click('[data-place="sor"]');
    await page.click('#playBtn'); await page.waitForTimeout(700); await page.click('#playBtn');

    // Årstidene
    await page.click('#homeBtn');
    await page.click('.act[data-act="aar"]');
    await page.waitForTimeout(400);
    for (const s of ['sommer', 'host', 'vinter', 'var']) {
      await page.click(`[data-season="${s}"]`);
      await page.waitForFunction(() => JS.G.targetD == null, null, { timeout: 8000 }).catch(() => errors.push(vp.name + ': jorda kom ikke fram til ' + s));
      const got = await page.evaluate(() => JS.seasonOf(JS.G.dShown));
      if (got !== s) errors.push(`${vp.name}: ${s} ga ${got}`);
      await page.waitForTimeout(200);
      if (vp.name === 'ipad' || s === 'sommer') await shot(page, `${vp.name}-aar-${s}`);
    }
    // Årstidene i Thailand
    await page.click('[data-place="thai"]');
    for (const s of ['regn', 'kjolig', 'varm']) {
      await page.click(`[data-season="${s}"]`);
      await page.waitForFunction(() => JS.G.targetD == null, null, { timeout: 8000 }).catch(() => errors.push(vp.name + ': jorda kom ikke fram til ' + s));
      const got = await page.evaluate(() => JS.thSeasonOf(JS.G.dShown));
      if (got !== s) errors.push(`${vp.name}: Thailand ${s} ga ${got}`);
      await page.waitForTimeout(200);
      if (vp.name === 'ipad' || s === 'varm') await shot(page, `${vp.name}-aar-thai-${s}`);
    }
    await page.click('[data-place="sor"]');
    await page.click('[data-season="sommer"]');
    await page.waitForFunction(() => JS.G.targetD == null, null, { timeout: 8000 });
    // dra jorda rundt sola
    const O = await page.evaluate(() => JS.G.layout);
    const d0 = await page.evaluate(() => JS.G.dShown);
    await page.mouse.move(box.x + O.ex, box.y + O.ey);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) {
      const a = Math.atan2((O.cy - O.ey) / (O.Ry / O.Rx), O.ex - O.cx) - i * 0.05;
      await page.mouse.move(box.x + O.cx + O.Rx * Math.cos(a), box.y + O.cy - O.Ry * Math.sin(a));
    }
    await page.mouse.up();
    const d1 = await page.evaluate(() => JS.G.dShown);
    if (Math.abs(d1 - d0) < 10) errors.push(`${vp.name}: jorda flyttet seg ikke når den ble dratt (${d0} → ${d1})`);

    // Lek og svar: fem runder
    await page.click('#homeBtn');
    await page.click('.act[data-act="lek"]');
    for (let r = 0; r < 5; r++) {
      await page.waitForFunction(() => JS.G.quiz && !JS.G.quiz.ok, null, { timeout: 15000 });
      await page.waitForTimeout(300);
      const q = await page.evaluate(() => ({ type: JS.G.quiz.type, ans: JS.G.quiz.ans }));
      await shot(page, `${vp.name}-lek-${r}-${q.type}`);
      if (q.type === 'dn' || q.type === 'season') {
        const wrong = await page.$(`.ans:not([data-v="${q.ans}"])`);
        await wrong.click();
        if (!(await wrong.isDisabled())) errors.push(`${vp.name}: feil svar ble ikke slått av`);
        await page.click(`.ans[data-v="${q.ans}"]`);
      } else if (q.type === 'spin') {
        await page.evaluate((ans) => { JS.G.rot = JS.rotForHour('sor', ans === 'dag' ? 12 : 0); JS.G.vel = 0; }, q.ans);
      } else {
        await page.evaluate((ans) => { JS.G.targetD = JS.SEASON[ans].day; }, q.ans);
      }
      await page.waitForFunction((r) => JS.G.done === r + 1, r, { timeout: 15000 }).catch(() => errors.push(`${vp.name}: runde ${r} (${q.type}) ble ikke godkjent`));
      if (r === 0) await shot(page, `${vp.name}-lek-${r}-riktig`);
    }
    await page.waitForSelector('#party:not(.hidden)', { timeout: 20000 }).catch(() => errors.push(vp.name + ': ingen feiring'));
    await page.waitForTimeout(600);
    await shot(page, `${vp.name}-feiring`);
    // ikke noe utenfor skjermen
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight);
    if (overflow) errors.push(vp.name + ': siden ruller');
    (await page.evaluate(() => window.__said)).forEach((t) => said.add(t));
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
