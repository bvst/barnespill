// Automatisk test av Dyrepasseren: spiller gjennom mat, bad, lek, søvn og pynt for hvert dyr,
// sjekker at stjerner deles ut, at alt virker offline, og tar skjermbilder.
// Bruk: node tools/test.js [mappe-for-skjermbilder]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } };
const wait = (p, ms) => p.waitForTimeout(ms);

(async () => {
  // Lydfilene i sw.js og DP.VOICE_FILES må finnes, og alle voice-filer må være med.
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const f of fs.readdirSync(path.join(root, 'voice')).filter((f) => f.endsWith('.mp3'))) check(listed.includes('voice/' + f), 'sw.js misses voice/' + f);

  const srv = await serve(8142);
  const browser = await chromium.launch();

  // Enhetens egen stemme: bare en norsk stemme skal brukes, aldri dansk eller engelsk.
  {
    // Uten taleklipp (de blokkeres her) skal enhetens norske stemme lese opp.
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, serviceWorkers: 'block' });
    await ctx.route('**/voice/*.mp3', (r) => r.abort());
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const voices = [{ name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Sara', lang: 'da-DK', localService: true },
        { name: 'Nora', lang: 'nb-NO', localService: true }];
      window.__spoken = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, addEventListener() {}, cancel() {}, resume() {}, paused: false,
        speak(u) { window.__spoken.push({ text: u.text, voice: u.voice && u.voice.name, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 50); } } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: function (t) { this.text = t; } });
    });
    await page.goto('http://localhost:8142/index.html');
    await wait(page, 400);
    await page.mouse.click(500, 600);
    await wait(page, 600);
    await page.evaluate(() => DP.game.startCare('bjorn'));
    await wait(page, 1500);
    const spoken = (await page.evaluate(() => window.__spoken)).filter((x) => x.text.trim());
    console.log('device voice:', spoken);
    check(spoken.length >= 2, 'device voice speaks the phrases');
    check(spoken.every((x) => x.voice === 'Nora' && x.lang === 'nb-NO'), 'device voice is always the Norwegian one');
    check(spoken.some((x) => x.text === 'Hei! Hvem vil du passe på i dag?') && spoken.some((x) => x.text === 'Hei! Jeg er Bjørn!'), 'device voice says hello and the animal greeting');
    await ctx.close();
  }
  const sizes = [['ipad-land', 1180, 820], ['phone-port', 390, 844], ['phone-land', 844, 390]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8142/index.html');
    await wait(page, 600);
    if (shots) await page.screenshot({ path: `${shots}/${name}-0-title.png` });
    await page.mouse.click(w / 2, h * 0.86);
    await wait(page, 500);
    check(await page.evaluate(() => DP.game.scene) === 'park', name + ': title -> park');
    if (shots) await page.screenshot({ path: `${shots}/${name}-1-park.png` });

    for (const id of ['gepard', 'kanin', 'bjorn', 'pingvin']) {
      await page.evaluate((id) => { DP.game.goPark(); }, id);
      await wait(page, 100);
      // trykk på dyrets kort i parken
      const idx = ['gepard', 'kanin', 'bjorn', 'pingvin'].indexOf(id);
      const pt = await page.evaluate((idx) => {
        const top = 90, cols = (innerWidth - 24) / (innerHeight - 100) > 2.2 ? 4 : 2;
        const cw = (innerWidth - 24) / cols, ch = (innerHeight - top - 12) / (4 / cols);
        return { x: 12 + (idx % cols) * cw + cw / 2, y: top + Math.floor(idx / cols) * ch + ch / 2 };
      }, idx);
      await page.mouse.click(pt.x, pt.y);
      await wait(page, 400);
      check(await page.evaluate(() => DP.game.scene === 'care' && DP.game.care.id), name + ': opened ' + id);
      const opened = await page.evaluate(() => DP.game.care && DP.game.care.id);
      if (opened !== id) { await page.evaluate((id) => DP.game.startCare(id), id); await wait(page, 300); }
      const need = (n) => page.evaluate((n) => DP.game.state.animals[DP.game.care.id].needs[n], n);
      const lay = () => page.evaluate(() => { const L = DP.game.layout(); return { ax: L.ax, gy: L.gy, s: L.s, slots: L.slots, tb: L.tb, tabs: L.tabs }; });
      const tool = async (i) => { const L = await lay(); const r = Math.min(L.tb * 0.4, (w - 24) / 11.5), gap = Math.min(r * 2.6, (w - 24) / 5); await page.mouse.click(w / 2 + (i - 2) * gap, h - L.tb / 2); await wait(page, 700); };

      // MAT: dra feil mat først, så riktig mat til munnen
      await tool(0);
      check(await page.evaluate(() => DP.game.care.mode) === 'mat', name + ': ' + id + ' food mode via toolbar');
      if (await page.evaluate(() => DP.game.care.mode) !== 'mat') await page.evaluate(() => DP.game.setMode('mat'));
      await page.waitForFunction(() => DP.game.care.foods.length === 3 && DP.game.care.foods.every((f) => f.x != null));
      for (let tries = 0; tries < 4 && (await need('mat')) < 0.99; tries++) {
        await page.waitForFunction(() => DP.game.care.foods.length === 3 && DP.game.care.foods.every((f) => f.x != null && f.state === 'idle'));
        const L = await lay();
        const foods = await page.evaluate(() => DP.game.care.foods.map((f) => ({ f: f.f, x: f.x, y: f.y, state: f.state })));
        const right = await page.evaluate(() => DP.ANIMALS.find((a) => a.id === DP.game.care.id).food);
        if (tries === 0) {
          const wrong = foods.find((f) => f.f !== right);
          await page.mouse.move(wrong.x, wrong.y); await page.mouse.down(); await page.mouse.move(L.ax, L.gy - 180 * L.s, { steps: 8 }); await page.mouse.up();
          await wait(page, 900);
          check(await page.evaluate(() => DP.game.care.wrong) === 1, name + ': wrong food rejected for ' + id);
        }
        const f = (await page.evaluate(() => DP.game.care.foods.map((f) => ({ f: f.f, x: f.x, y: f.y })))).find((f) => f.f === right);
        await page.mouse.move(f.x, f.y); await page.mouse.down(); await page.mouse.move(L.ax, L.gy - 180 * L.s, { steps: 8 });
        if (shots && id === 'kanin' && tries === 0) await page.screenshot({ path: `${shots}/${name}-2-food.png` });
        await page.mouse.up();
        await wait(page, 2400);
      }
      check((await need('mat')) >= 0.99, name + ': ' + id + ' fed');

      // BAD: skrubb over hele dyret, så dusj
      await tool(1);
      check(await page.evaluate(() => DP.game.care.mode) === 'bad', name + ': ' + id + ' bad mode via toolbar');
      for (let pass = 0; pass < 3; pass++) {
        const L = await lay();
        await page.mouse.move(L.slots[0].x, L.slots[0].y); await page.mouse.down();
        for (let yy = -300; yy <= -20; yy += 20) {
          await page.mouse.move(L.ax - 90 * L.s, L.gy + yy * L.s, { steps: 3 });
          await page.mouse.move(L.ax + 90 * L.s, L.gy + yy * L.s, { steps: 3 });
        }
        if (shots && id === 'bjorn' && pass === 0) await page.screenshot({ path: `${shots}/${name}-3-bath.png` });
        await page.mouse.up();
        if (await page.evaluate(() => DP.game.care.dirt.every((d) => d.a <= 0.02))) break;
      }
      const L2 = await lay();
      await page.mouse.click(L2.slots[1].x, L2.slots[1].y);
      await wait(page, 2000);
      check((await need('bad')) >= 0.99, name + ': ' + id + ' washed');

      // LEK: kast ballen tre ganger
      await tool(2);
      check(await page.evaluate(() => DP.game.care.mode) === 'lek', name + ': ' + id + ' lek mode via toolbar');
      for (let i = 0; i < 4 && (await need('lek')) < 0.99; i++) {
        const L = await lay();
        await page.mouse.move(L.slots[0].x, L.slots[0].y); await page.mouse.down(); await page.mouse.move(L.slots[0].x - 20, L.slots[0].y - 80, { steps: 4 }); await page.mouse.up();
        if (shots && id === 'pingvin' && i === 0) { await wait(page, 750); await page.screenshot({ path: `${shots}/${name}-4-play.png` }); }
        await wait(page, 2700);
      }
      check((await need('lek')) >= 0.99, name + ': ' + id + ' played');

      // SOVE: slå av lyset, vent, vekk med sola
      await tool(3);
      check(await page.evaluate(() => DP.game.care.mode) === 'sove', name + ': ' + id + ' sove mode via toolbar');
      const L3 = await lay();
      await page.mouse.click(L3.slots[0].x, L3.slots[0].y);
      await wait(page, 2500);
      if (shots && id === 'gepard') await page.screenshot({ path: `${shots}/${name}-5-sleep.png` });
      await wait(page, 5500);
      check((await need('sove')) >= 0.99, name + ': ' + id + ' slept');
      const before = await page.evaluate(() => DP.game.state.stars);
      await page.mouse.click(L3.slots[0].x, L3.slots[0].y);
      await wait(page, 1500);
      check(await page.evaluate(() => !DP.game.care.night), name + ': ' + id + ' woke up');
      if (shots && id === 'gepard') await page.screenshot({ path: `${shots}/${name}-6-celebrate.png` });
      await wait(page, 1500);
      check(await page.evaluate(() => DP.game.state.animals[DP.game.care.id].celebrated), name + ': ' + id + ' celebrated');
      check(await page.evaluate(() => DP.game.state.stars) >= before, name + ': stars kept');

      // PYNT: ta på første pynt
      await tool(4);
      check(await page.evaluate(() => DP.game.care.mode) === 'pynt', name + ': ' + id + ' pynt mode via toolbar');
      const L4 = await lay();
      await page.mouse.click(L4.slots[0].x, L4.slots[0].y);
      await page.mouse.click(L4.slots[2].x, L4.slots[2].y);
      await wait(page, 600);
      // pynten åpner fanen med ny pynt (hvis det er kommet noe), så dyret kan ha fått på seg noe fra en annen gruppe enn hodet
      check(await page.evaluate(() => Object.keys(DP.game.state.animals[DP.game.care.id].wear).length > 0), name + ': ' + id + ' dressed');
      if (shots && id === 'pingvin') await page.screenshot({ path: `${shots}/${name}-7-dress.png` });
      // fanene: genser og bukser
      if (id === 'gepard') {
        for (const g of ['top', 'legs']) {
          const tab = (await lay()).tabs.find((t) => t.g === g);
          await page.mouse.click(tab.x, tab.y);
          await wait(page, 300);
          check(await page.evaluate(() => DP.game.care.group) === g, name + ': tab ' + g);
          const sl = (await lay()).slots[0];
          await page.mouse.click(sl.x, sl.y);
          await wait(page, 300);
          check(await page.evaluate((g) => !!DP.game.state.animals.gepard.wear[g], g), name + ': wears ' + g);
        }
      }
    }
    check(await page.evaluate(() => DP.game.state.stars) === 4, name + ': 4 stars after caring for all 4 animals');
    await page.evaluate(() => DP.game.goPark());
    await wait(page, 500);
    if (shots) await page.screenshot({ path: `${shots}/${name}-8-park-happy.png` });

    // lagring overlever omlasting, og spillet virker offline
    await page.evaluate(() => navigator.serviceWorker.ready);
    await wait(page, 1500);
    await ctx.setOffline(true);
    await page.reload();
    await wait(page, 800);
    check(await page.evaluate(() => DP.game.state.stars) === 4, name + ': stars saved across reload (offline)');
    const voices = await page.evaluate(async () => { DP.audio.init(); await new Promise((r) => setTimeout(r, 1500)); return DP.VOICE_FILES.filter((k) => DP.audio.hasVoice(k)).length; });
    check(voices === (await page.evaluate(() => DP.VOICE_FILES.length)), name + ': all voice clips load offline (' + voices + ')');
    check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? `${fail.length} CHECKS FAILED` : 'ALL CHECKS PASSED');
  process.exit(fail.length ? 1 : 0);
})();
