// Spiller gjennom et helt bygg automatisk og tar skjermbilder underveis.
// Bruk: node tools/test.js [hus|hoyhus|lave] [utmappe]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
const type = process.argv[2] || 'hus';
const out = process.argv[3] || path.join(require('os').tmpdir(), 'byggeplassen-shots');
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const srv = await serve(8151);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 620 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8151/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${type}-00-menu.png` });
  // Husk alt spillet sier, så vi kan sjekke at hver setning står i tools/phrases.json (og har et klipp).
  await page.evaluate(() => { window.__said = []; BP.Voice.on = true; const say = BP.Voice.say.bind(BP.Voice); BP.Voice.say = t => { window.__said.push(t); say(t); }; });
  await page.evaluate(() => { BP.start(); BP.S.speed = 4; });
  let n = 1, lastStage = 'x', shots = 0, t0 = Date.now();
  const snap = async (name) => page.screenshot({ path: `${out}/${type}-${String(n++).padStart(2, '0')}-${name}.png` });
  const want = new Set([1.5, 4, 9, 14]);
  let tick = 0;
  while (Date.now() - t0 < 120000) {
    const st = await page.evaluate(() => ({
      stage: BP.S.stage, await: BP.S.await && BP.S.await.target,
      choose: !document.getElementById('choose').classList.contains('hidden'),
      palette: !document.getElementById('palette').classList.contains('hidden'),
      ok: !document.getElementById('paintOk').classList.contains('hidden'),
      done: !document.getElementById('done').classList.contains('hidden'),
      hint: document.getElementById('hint').textContent, street: BP.S.street.length
    }));
    tick++;
    if (st.stage !== lastStage) { lastStage = st.stage; await page.waitForTimeout(200); await snap('stage-' + st.stage); }
    if (st.choose) { if (tick % 3 === 0) await snap('choose'); await page.evaluate(t => BP.choose(t), type); }
    else if (st.done) { await snap('done'); break; }
    else if (st.palette) { if (!st.ok) await page.evaluate(() => BP.choose('#3E80DA')); else { await page.waitForTimeout(400); await snap('painted'); await page.evaluate(() => BP.choose('ok')); } }
    else if (st.await === 'slot') { await page.evaluate(() => BP.slot()); }
    else if (st.await) { await page.evaluate(() => BP.tap()); }
    if (tick % 12 === 0) await snap('t');
    await page.waitForTimeout(250);
  }
  console.log('errors:', errors);
  console.log('time', (Date.now() - t0) / 1000);
  // Tale: alt spillet sa skal stå i tools/phrases.json, og alle klipp i voice.js skal finnes og være med i sw.js.
  const fail = [];
  const phrases = require('./phrases.json');
  const said = [...new Set(await page.evaluate(() => window.__said))];
  const clean = await page.evaluate(t => t.map(x => x.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim()), said);
  const keys = await page.evaluate(t => t.map(x => BP.voiceKey(x)), clean);
  const missing = [...new Set(clean.filter((t, i) => phrases[keys[i]] !== t))];
  console.log('said', said.length, 'phrases; not in tools/phrases.json:', missing);
  if (missing.length) fail.push('phrases missing');
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const clips = await page.evaluate(() => [...BP.Clips.have]);
  const bad = clips.filter(k => !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
  if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('not in voice.js: ' + f);
  console.log('voice clips', clips.length, 'problems:', bad);
  if (bad.length) fail.push('voice clips');
  if (clips.length) {
    const plays = await page.evaluate(async () => { BP.Voice.say('Hva vil du bygge?'); await new Promise(r => setTimeout(r, 800)); return !!BP.Clips.src; });
    console.log('clip plays:', plays);
    if (!plays) fail.push('clip does not play');
  }
  if (errors.length) fail.push('page errors');
  if (!said.length) fail.push('nothing was said');
  console.log(fail.length ? 'TESTS FAILED: ' + fail.join(', ') : 'TESTS PASSED');
  await browser.close(); srv.close();
  process.exit(fail.length ? 1 : 0);
})();
