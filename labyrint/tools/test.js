// Tester spillet i en ekte nettleser: alle nivåer, tegning, viskelær, angre,
// visk ut alt, fasit, og at spillet starter uten nett. Skjermbilder havner i screenshots/.
// Tale: alt spillet sier skal stå i tools/phrases.json, og klippene i voice.js skal finnes og være med i sw.js.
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
  const PORT = +process.env.PORT || 8132;   // PORT=... node tools/test.js hvis porten er opptatt
  const srv = await serve(PORT);
  const browser = await chromium.launch();
  const fails = [];
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
  const said = [];
  // Husk alt spillet sier (LAB.Voice.say), så vi kan sjekke det mot tools/phrases.json.
  const listen = (page) => page.evaluate(() => {
    window.__said = []; LAB.Voice.on = true;
    const say = LAB.Voice.say.bind(LAB.Voice);
    LAB.Voice.say = (t) => { window.__said.push(t); say(t); };
  });
  const heard = async (page) => { const s = await page.evaluate(() => window.__said); said.push(...s); return s; };

  for (const [label, opts] of [['ipad-liggende', { viewport: { width: 1180, height: 820 }, hasTouch: true }],
                               ['mobil-staende', devices['iPhone 13']],
                               ['mobil-liggende', devices['iPhone 13 landscape']]]) {
    const ctx = await browser.newContext({ ...opts, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/`);
    check(await page.isVisible('#levelDialog'), `${label}: nivåvalg vises ved start`);
    await listen(page);
    await page.click('#levelDialog h1');
    check((await heard(page)).includes('Hvor vanskelig skal labyrinten være?'), `${label}: første trykk leser spørsmålet`);
    await page.screenshot({ path: path.join(SHOTS, `${label}-0-nivaa.png`) });

    for (let i = 0; i < 5; i++) {
      if (i) await page.click('#newBtn');
      await page.locator('.level').nth(i).click();
      const m = await page.evaluate(() => { const m = LAB.maze; return { cols: m.cols, rows: m.rows, len: LAB.solution(m).length, cells: m.open.every((v) => v > 0) }; });
      check(m.cells && m.len > 1, `${label}: nivå ${i + 1} gir ${m.cols}x${m.rows}, vei ${m.len} ruter`);
    }
    await page.click('#newBtn'); await page.locator('.level').nth(2).click();
    const theme = await page.evaluate(() => LAB.theme);
    check((await page.evaluate(() => window.__said)).slice(-1)[0] === theme[2], `${label}: ny labyrint sier «${theme[2]}»`);
    if (label === 'ipad-liggende') {
      await page.waitForTimeout(9500);
      check((await page.evaluate(() => window.__said)).slice(-1)[0].startsWith('Tegn veien'), `${label}: forklarer tegning når barnet ikke har begynt`);
    }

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

    // tegn hele veien: da roses barnet
    const pts = await page.evaluate(() => { const m = LAB.maze; return LAB.solution(m).map((c) => LAB.cellCenter(c)); });
    await page.locator('.swatch').nth(2).click();
    await page.mouse.move(box.x + pts[0][0], box.y + pts[0][1]); await page.mouse.down();
    for (const [x, y] of pts) await page.mouse.move(box.x + x, box.y + y, { steps: 3 });
    await page.mouse.up();
    check(await page.evaluate(() => LAB.found), `${label}: hele veien tegnet gir ros`);
    const s2 = await heard(page);
    check(s2.slice(-1)[0] === theme[3], `${label}: sier «${theme[3]}»`);
    for (const t of ['Viskelæret visker bort det du drar over.', 'Angre tar bort det siste du tegnet.', 'Alt er visket ut.', 'Her er den riktige veien.'])
      check(s2.filter((x) => x === t).length === 1, `${label}: sier «${t}» én gang`);

    // klippet spilles (når det finnes klipp)
    if (label === 'ipad-liggende' && await page.evaluate(() => LAB.Clips.have.size)) {
      const plays = await page.evaluate(async () => { LAB.Voice.say(LAB.SAY.level); await new Promise((r) => setTimeout(r, 800)); return !!LAB.Clips.src; });
      check(plays, `${label}: taleklipp spilles`);
    }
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

  // Tale: alt spillet sa skal stå i tools/phrases.json, og alle klipp i voice.js skal finnes og være med i sw.js.
  const root = path.join(__dirname, '..');
  const phrases = require('./phrases.json');
  const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const missing = [...new Set(said)].filter((t) => phrases[key(t)] !== t);
  check(said.length && !missing.length, `tale: ${new Set(said).size} ulike setninger sagt, alle i tools/phrases.json ${missing.join(' | ')}`);
  global.window = {};
  new Function('window', fs.readFileSync(path.join(root, 'voice.js'), 'utf8'))(global.window);
  const clips = global.window.LB_VOICE || [];
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const bad = clips.filter((k) => !phrases[k] || !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
  if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('ikke i voice.js: ' + f);
  if (!sw.includes("'./voice.js'")) bad.push('voice.js mangler i sw.js');
  check(!bad.length, `tale: ${clips.length} klipp i voice.js, finnes og er i sw.js ${bad.join(' | ')}`);
  console.log(fails.length ? `${fails.length} FEIL` : 'ALLE TESTER OK');
  process.exit(fails.length ? 1 : 0);
})();
