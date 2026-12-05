// Spiller gjennom begge banene automatisk og sjekker talen.
// Bruk: node tools/test.js [utmappe for skjermbilder]
// Alt spillet sier skal stå i tools/phrases.json, og alle klipp i voice.js skal finnes og være med i sw.js.
// Kjøres over http (tools/serve.js), for file:// kan ikke hente klippene.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
const out = process.argv[2] || path.join(require('os').tmpdir(), 'dyrelopet-shots');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const srv = await serve(8152);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  const errors = [];
  const fail = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8152/index.html');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);
  // Husk alt spillet sier.
  await page.evaluate(() => {
    window.__said = [];
    const V = DyreLop.Voice; V.on = true;
    const say = V.say.bind(V);
    V.say = t => { window.__said.push(t); say(t); };
  });
  const said = () => page.evaluate(() => window.__said.slice());
  // Første trykk på menyen (utenfor knappene) starter lyden og leser menyen.
  await page.mouse.click(4, 4);
  await page.waitForTimeout(100);
  if (!(await said()).includes(await page.evaluate(() => DyreLop.SAY.menu))) fail.push('menu not said on first tap');
  await page.screenshot({ path: `${out}/00-menu.png` });

  // Spiller én etappe fort: hopper, bruker superkraften og samler til oppgaven er klar.
  const runLeg = () => page.evaluate(() => {
    const D = DyreLop, g = D.game;
    for (let i = 0; i < 20000 && (g.state === 'running' || g.state === 'countdown' || g.state === 'finishing'); i++) {
      const A = g.legs[g.leg];
      if (g.state === 'running') {
        if (g.p.collected < A.target - 1) g.p.collected = A.target - 1;
        if (i % 40 === 0) D.jump();
        if (i % 150 === 0) D.useAbility();
      }
      D.update(1 / 30);
      D.updateHud();
    }
    return g.state;
  });
  for (const [n, track] of ['dyr', 'katt', 'dyr'].entries()) {
    // Tredje runde: en treg gammel rekord, så «Ny rekord!» blir sagt.
    if (n === 2) await page.evaluate(() => localStorage.setItem('dyrelop_best_dyr', JSON.stringify({ total: 9999, legs: [999, 999, 999, 999] })));
    await page.click('#track-' + track);
    for (let leg = 0; leg < 4; leg++) {
      await page.waitForTimeout(150);
      const st = await page.evaluate(() => DyreLop.game.state);
      if (st !== 'intro') { fail.push(`expected intro on ${track} leg ${leg}, got ${st}`); break; }
      if (leg === 1) await page.screenshot({ path: `${out}/${track}-intro.png` });
      await page.click('#goBtn');
      const end = await runLeg();
      if (end !== 'intro' && end !== 'end') { fail.push(`leg ${track}/${leg} ended in ${end}`); break; }
    }
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${track}-end.png` });
    await page.click('#menuBtn');
  }
  // «Velg selv»: skjermen sier hva barnet skal gjøre, og navnet på dyret det trykker på. Pingvinen løper først.
  await page.click('#track-egen');
  await page.waitForTimeout(150);
  await page.evaluate(() => { while (document.querySelector('#pickSlots .slot.full')) document.querySelector('#pickSlots .slot.full').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.click('#pickAnimals .animal:nth-child(4)');
  await page.click('#pickAnimals .animal:nth-child(2)');
  await page.click('#pickGo');
  await page.waitForTimeout(150);
  await page.click('#goBtn');
  await runLeg();
  await page.waitForTimeout(150);
  await page.click('#goBtn');
  await runLeg();
  await page.waitForTimeout(150);
  await page.click('#menuBtn');
  const want = await page.evaluate(() => {
    const D = DyreLop, S = D.SAY, w = [S.menu, S.jump, S.task, S.swap, S.goal, S.end, S.record, S.pick, S.name(D.DEFS.pingvin), S.name(D.DEFS.kanin), S.intro(D.DEFS.pingvin, 0), S.intro(D.DEFS.kanin, 1)];
    for (const T of D.TRACKS) D.trackLegs(T).forEach((A, i) => { w.push(S.intro(A, i)); w.push(S.ability(A)); });
    return w.map(D.speechText);
  });
  const clean0 = await page.evaluate(t => t.map(DyreLop.speechText), await said());
  const notSaid = want.filter(t => !clean0.includes(t));
  console.log('expected lines not said during playthrough:', notSaid);
  if (notSaid.length) fail.push('lines not said');

  // Pause og lyd av stopper talen.
  const stopped = await page.evaluate(async () => {
    const D = DyreLop;
    D.Snd.setMuted(true); D.Voice.say(D.SAY.menu);
    await new Promise(r => setTimeout(r, 300));
    const muted = !D.Clips.src;
    D.Snd.setMuted(false);
    return muted;
  });
  if (!stopped) fail.push('speech while muted');

  console.log('errors:', errors);
  const phrases = require('./phrases.json');
  const all = [...new Set(await said())];
  const clean = await page.evaluate(t => t.map(DyreLop.speechText), all);
  const keys = await page.evaluate(t => t.map(x => DyreLop.voiceKey(x)), clean);
  const missing = [...new Set(clean.filter((t, i) => phrases[keys[i]] !== t))];
  console.log('said', all.length, 'phrases; not in tools/phrases.json:', missing);
  if (missing.length) fail.push('phrases missing');
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  if (!sw.includes("'./voice.js'")) fail.push('voice.js not in sw.js');
  const clips = await page.evaluate(() => [...DyreLop.Clips.have]);
  const bad = clips.filter(k => !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
  if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) bad.push('not in voice.js: ' + f);
  console.log('voice clips', clips.length, 'problems:', bad);
  if (bad.length) fail.push('voice clips');
  if (clips.length) {
    const plays = await page.evaluate(async () => {
      const D = DyreLop; D.Voice.say(D.SAY.menu);
      await new Promise(r => setTimeout(r, 800));
      return !!D.Clips.src;
    });
    console.log('clip plays:', plays);
    if (!plays) fail.push('clip does not play');
    const paused = await page.evaluate(async () => {
      const D = DyreLop; D.Voice.stop();
      await new Promise(r => setTimeout(r, 100));
      return !D.Clips.src;
    });
    if (!paused) fail.push('clip not stopped');
  }
  if (errors.length) fail.push('page errors');
  if (!all.length) fail.push('nothing was said');
  console.log(fail.length ? 'TESTS FAILED: ' + fail.join(', ') : 'TESTS PASSED');
  await browser.close(); srv.close();
  process.exit(fail.length ? 1 : 0);
})();
