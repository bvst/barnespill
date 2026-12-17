// Spilltest i en iPad-lignende nettleser: tegner en fisk, fyller den, slipper den ut,
// mater, drar pynt inn, sjekker at alt lagres og at spillet virker uten nett.
// Sjekker også talen: alt spillet sier skal stå i tools/phrases.json, og taleklippene skal finnes og virke.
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
  // Husk alt spillet sier (også på tvers av omlastinger), så vi kan sjekke det mot tools/phrases.json.
  const said = [];
  const hook = () => page.evaluate(() => {
    window.__said = []; const say = TA.Voice.say.bind(TA.Voice);
    TA.Voice.say = (t, soft) => { const r = say(t, soft); if (r) window.__said.push(t); return r; };
  });
  const collect = async () => { said.push(...await page.evaluate(() => window.__said || [])); };

  await page.goto(base);
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0);
  await hook();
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
  await page.waitForTimeout(2500); // dyrene spiser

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
  for (const n of [2, 3, 4, 1]) { await page.click(`.kind:nth-child(${n})`); await page.waitForTimeout(150); }
  await page.screenshot({ path: path.join(out, '02-tegnebord.png') });
  await page.waitForTimeout(300);
  await page.click('#btnDone', { force: true });
  await page.waitForTimeout(400);
  checks.afterRelease = await page.evaluate(() => TA.S.creatures.length);
  await page.screenshot({ path: path.join(out, '03-slipper-ut.png') });
  await page.waitForTimeout(2500);

  // mat en gang til (første gang snakket velkomsthilsenen): «Nam, nam!»
  await page.mouse.click(spot[0], spot[1]);
  await page.waitForTimeout(3000);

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
  await collect();
  await page.reload();
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0);
  await hook();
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
  await collect();
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.TA && TA.S.creatures.length > 0, null, { timeout: 5000 }).catch(() => {});
  await hook().catch(() => {});
  checks.offline = await page.evaluate(() => !!window.TA && TA.S.creatures.length);
  await ctx.setOffline(false);

  // stående iPad
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, '06-staaende.png') });
  await page.click('#btnDraw', { force: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '07-tegnebord-staaende.png') });
  await page.click('#btnDone', { force: true }); // tomt ark: «Tegn et dyr først!»
  await page.waitForTimeout(300);
  await collect();

  // Tale: alt spillet sa skal stå i tools/phrases.json, og alle klipp i voice.js skal finnes og være med i sw.js.
  const speech = [];
  const phrases = JSON.parse(fs.readFileSync(path.join(__dirname, 'phrases.json'), 'utf8'));
  const uniq = [...new Set(said)];
  const keys = await page.evaluate((t) => t.map((x) => TA.voiceKey(x)), uniq);
  const missing = uniq.filter((t, i) => phrases[keys[i]] !== t);
  console.log('said', uniq, '\nnot in tools/phrases.json:', missing);
  if (missing.length) speech.push('phrases missing');
  if (!uniq.length) speech.push('nothing was said');
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const clips = await page.evaluate(() => [...TA.Clips.have]);
  const bad = clips.filter((k) => !phrases[k] || !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
  if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('not in voice.js: ' + f);
  if (!sw.includes("'./voice.js'")) bad.push('voice.js not in sw.js');
  console.log('voice clips', clips.length, 'problems:', bad);
  if (bad.length) speech.push('voice clips');
  if (clips.length) {
    const plays = await page.evaluate(async () => {
      TA.Voice.say('Hei! Trykk på fargestiften, og tegn et dyr!');
      await new Promise((r) => setTimeout(r, 800));
      return !!TA.Clips.src;
    });
    console.log('clip plays:', plays);
    if (!plays) speech.push('clip does not play');
  }
  // lyden av: talen stopper, og ingenting blir sagt
  const muted = await page.evaluate(async () => {
    document.getElementById('btnSound').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const r = TA.Voice.say('Tegn en fisk!');
    await new Promise((res) => setTimeout(res, 300));
    const quiet = !r && !TA.Clips.src && !TA.S.sound;
    document.getElementById('btnSound').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return quiet && TA.S.sound;
  });
  console.log('quiet when muted:', muted);
  if (!muted) speech.push('speaks when muted');
  checks.speech = speech.length ? speech.join(', ') : 'ok';

  console.log(checks, errors);
  const ok = checks.seeded === 4 && checks.food > 0 && checks.afterRelease === 5 && checks.fillOutsideIgnored &&
    checks.decor === 5 && checks.persisted[0] === 5 && checks.persisted[1] === 5 && checks.offline === 5 && checks.speech === 'ok' && !errors.length;
  console.log(ok ? 'ALL CHECKS PASSED' : 'CHECKS FAILED');
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
