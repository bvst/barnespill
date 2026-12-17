// Spiller gjennom alle 100 bildene ved å trykke på feilene, sjekker at Start fortsetter der man slapp,
// og at spillet virker offline. (tools/check-levels.js sjekker at hver feil faktisk synes.)
// Sjekker også talen: alt spillet sier skal stå i tools/phrases.json, klippene i voice.js skal finnes
// og være med i sw.js, og et klipp skal faktisk spilles (når det finnes klipp).
// Bruk: node finnfeil/tools/test.js
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');

async function tapLogical(page, k, x, y) {
  const box = await page.locator(k ? '#picB' : '#picA').boundingBox();
  await page.mouse.click(box.x + x / 400 * box.width, box.y + y / 300 * box.height);
}

(async () => {
  const root = path.join(__dirname, '..');
  const srv = await serve(8133, root);
  const browser = await chromium.launch();
  const problems = [];
  const phrases = require('./phrases.json');
  const said = new Set();
  for (const [label, opts] of [['landscape', { viewport: { width: 1024, height: 640 } }], ['phone-portrait', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...opts, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push(label + ': ' + e.message));
    await page.goto('http://localhost:8133/');
    // Husk alt spillet sier, så vi kan sjekke at hver setning står i tools/phrases.json.
    await page.evaluate(() => { window.__said = []; const V = FFTEST.Voice, say = V.say.bind(V); V.say = (t) => { window.__said.push(V.clean(t)); say(t); }; });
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
    (await page.evaluate(() => window.__said)).forEach((t) => said.add(t));
    if (label === 'landscape') {
      // alle feil-tekstene bildene kan få (ikke bare de fem som ble trukket) skal stå i lista
      const all = await page.evaluate(() => { const s = new Set(); for (let d = 0; d < FF.DIFFS.length; d++) for (let n = 1; n <= FF.TOTAL; n++) for (let k = 0; k < 20; k++) FF.level(n, d).items.forEach((i) => i.say && s.add(FFTEST.Voice.clean(i.say))); return [...s]; });
      all.forEach((t) => said.add(t));
      // stemmen: et klipp spilles hvis det finnes klipp
      const clips = await page.evaluate(() => [...FFTEST.Clips.have]);
      const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
      const bad = clips.filter((k) => !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
      if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('not in voice.js: ' + f);
      console.log('voice clips', clips.length, 'problems:', bad);
      if (bad.length) problems.push('voice clips: ' + bad.join(', '));
      if (clips.length) {
        const plays = await page.evaluate(async () => { FFTEST.Voice.say(FFTEST.SAY.intro); await new Promise((r) => setTimeout(r, 800)); const ok = !!FFTEST.Clips.src; FFTEST.Voice.stop(); return ok; });
        console.log('clip plays:', plays);
        if (!plays) problems.push('voice clip does not play');
      }
    }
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
    await page.evaluate(() => { window.__said = []; const V = FFTEST.Voice, say = V.say.bind(V); V.say = (t) => { window.__said.push(V.clean(t)); say(t); }; });
    await page.click('#hintBtn');
    (await page.evaluate(() => window.__said)).forEach((t) => said.add(t));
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
  // Tale: alt som ble sagt skal stå i tools/phrases.json (med samme nøkkel som spillet bruker).
  const keyOf = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const missing = [...said].filter((t) => phrases[keyOf(t)] !== t);
  console.log('said/possible', said.size, 'texts; not in tools/phrases.json:', missing);
  if (missing.length) problems.push('phrases missing from tools/phrases.json: ' + missing.join(' | '));
  if (!said.size) problems.push('nothing was said');
  console.log(problems.length ? problems.join('\n') + '\nTESTS FAILED' : 'ALL TESTS PASSED');
  await browser.close(); srv.close();
  process.exit(problems.length ? 1 : 0);
})();
