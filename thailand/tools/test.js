// Spiller gjennom alle lekene automatisk i en nettleser og sjekker at de blir ferdige uten feil.
// Sjekker også at alle filer sw.js lagrer finnes, og at alle taleklipp i voice.js finnes.
// Bruk: node thailand/tools/test.js [mappe-for-skjermbilder]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const root = path.join(__dirname, '..');
const shotDir = process.argv[2];
let fail = 0;
const bad = (m) => { fail++; console.log('FEIL:', m); };

const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
for (const [, f] of sw.matchAll(/'\.\/([^']+)'/g)) if (!fs.existsSync(path.join(root, f))) bad('sw.js lagrer en fil som ikke finnes: ' + f);
for (const f of ['art.js', 'game.js', 'style.css', 'voice.js', 'barnelas.js']) if (!sw.includes(`'./${f}'`)) bad('sw.js mangler ' + f);

(async () => {
  const srv = await serve(8164);
  const browser = await chromium.launch();
  for (const vp of [{ width: 1180, height: 820 }, { width: 844, height: 390 }]) {
    const page = await browser.newPage({ viewport: vp });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await page.goto('http://localhost:8164/index.html');
    await page.waitForTimeout(400);
    const voice = await page.evaluate(() => window.TH_VOICE);
    for (const k of voice.no) if (!fs.existsSync(path.join(root, 'voice', k + '.mp3'))) bad('mangler voice/' + k + '.mp3');
    for (const k of voice.th) if (!fs.existsSync(path.join(root, 'voice', 'th', k + '.mp3'))) bad('mangler voice/th/' + k + '.mp3');
    // Talen går fort i testen.
    await page.evaluate(() => { TH.Speech.say = async () => {}; });
    const tag = vp.width + 'x' + vp.height;
    for (const act of ['ris', 'marked', 'skikk', 'fest', 'fest', 'fest', 'phuthai']) {
      await page.evaluate((a) => { TH.showMenu(); TH.startAct(a); }, act);
      let ok = false;
      for (let i = 0; i < 400 && !ok; i++) {
        await page.waitForTimeout(120);
        if (await page.$('#party:not(.hidden)')) { ok = true; break; }
        if (shotDir && i === 25) await page.screenshot({ path: path.join(shotDir, `${tag}-${act}.png`) });
        // Trykk som et flinkt barn: riktig svar, det Yai ber om, eller det som blinker.
        await page.evaluate(() => {
          const want = [...document.querySelectorAll('.list [data-id]:not(.ok)')].map((d) => d.dataset.id);
          const c = document.querySelector('.choice:not(:disabled)[data-k="a"]')
            || want.map((id) => document.querySelector(`.obj.tap[data-id="${id}"]`)).find(Boolean)
            || document.querySelector('.tap.hint')
            || document.querySelector('.tile:not(:disabled)')
            || document.querySelector('.tap');
          if (c) c.click();
        });
      }
      if (!ok) bad(`${tag}: «${act}» ble ikke ferdig`);
      await page.evaluate(() => TH.closeParty());
    }
    await page.evaluate(() => { TH.showMenu(); TH.startAct('ord'); });
    await page.waitForTimeout(300);
    const words = await page.$$eval('.wtile:not(.locked)', (x) => x.length);
    if (words < 30) bad(`${tag}: bare ${words} ord lært etter alle lekene`);
    if (shotDir) await page.screenshot({ path: path.join(shotDir, `${tag}-ord.png`) });
    // Ingenting skal stikke utenfor skjermen.
    await page.evaluate(() => TH.showMenu());
    const over = await page.evaluate(() => [...document.querySelectorAll('#menu *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).length);
    if (over) bad(`${tag}: ${over} ting i menyen stikker utenfor skjermen`);
    for (const e of errs) bad(`${tag}: ${e}`);
    console.log(tag, 'ferdig, ord lært:', words);
    await page.close();
  }
  await browser.close();
  srv.close();
  console.log(fail ? fail + ' feil' : 'alt ok');
  process.exit(fail ? 1 : 0);
})();
