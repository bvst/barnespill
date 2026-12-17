// Automatisk test av Toghjelperen: spiller alle strekningene med ekte trykk og dra på en telefon
// og et nettbrett (drar biter til hullene, prøver feil bit, snur skinner, drar i kartet for å finne
// hull utenfor skjermen), og sjekker lagring, norsk stemme og at spillet virker uten nett.
// Bruk: node tools/test.js [mappe-for-skjermbilder]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } else if (process.env.VERBOSE) console.log('ok  ', msg); };
const PORT = 8146, URL = `http://localhost:${PORT}/index.html`;

// Det testen trenger å vite om brettet, lest ut av spillet
const state = (page) => page.evaluate(() => {
  const L = TH.game.L;
  if (!L) return { scene: TH.game.scene };
  return {
    scene: TH.game.scene, state: L.state, PW: L.PW, ts: L.ts, panX: L.panX, panY: L.panY, sel: L.sel, counts: L.counts, v: L.v,
    cam: { x: L.cam.x, y: L.cam.y },
    btns: L.btns.map((b) => ({ type: b.type, x: b.x + b.w / 2, y: b.y + b.h / 2 })),
    holes: L.lv.path.map((t, i) => ({ i, type: t.type, placed: !!t.placed, locked: t.locked, missing: t.missing, x: TH.game.sx(t.x + 0.5), y: TH.game.sy(t.y + 0.5) })).filter((t) => t.missing),
    done: Object.keys(TH.game.S.done).length,
  };
});
async function drag(page, x0, y0, x1, y1) {
  await page.mouse.move(x0, y0); await page.mouse.down();
  await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 });
  await page.waitForTimeout(40); await page.mouse.up(); await page.waitForTimeout(60);
}
// Dra i kartet til hullet er godt inne på skjermen. Gir antall drag.
async function bringIntoView(page, i, H) {
  let n = 0;
  for (; n < 30; n++) {
    const s = await state(page), h = s.holes.find((q) => q.i === i), m = s.ts * 0.6 + 20;
    const dx = h.x < m ? m - h.x : h.x > s.PW - m ? s.PW - m - h.x : 0;
    const dy = h.y < m ? m - h.y : h.y > H - m ? H - m - h.y : 0;
    if (!dx && !dy) break;
    const cl = (v, lim) => Math.max(-lim, Math.min(lim, v));
    const mx = cl(dx, s.PW * 0.35), my = cl(dy, H * 0.35);
    await drag(page, s.PW / 2 - mx / 2, H / 2 - my / 2, s.PW / 2 + mx / 2 + Math.sign(mx) * 12, H / 2 + my / 2 + Math.sign(my) * 12);
  }
  return n;
}

async function playAll(browser, vp, name) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: false });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.waitForTimeout(300);
  await page.evaluate(() => { TH.timeScale = 5; });
  const legs = await page.evaluate(() => TH.LEGS.map((l) => ({ n: l.n, fit: !!l.fit, rotate: !!l.rotate, miss: l.miss, last: l.lastOfLine })));
  check((await state(page)).scene === 'menu', name + ': starts on the map of the lines');
  if (shots) await page.screenshot({ path: path.join(shots, `${name}-menu.png`) });
  // Den store grønne knappen starter første strekning
  await page.mouse.click(vp.width / 2, vp.height - Math.max(70, Math.min(150, vp.height * 0.2)) * 0.5);
  await page.waitForTimeout(200);
  check((await state(page)).scene === 'play', name + ': the green button starts the first leg');
  let pans = 0;
  for (const leg of legs) {
    let s = await state(page);
    check(s.scene === 'play' && s.holes.length === leg.miss, `${name} leg ${leg.n}: ${leg.miss} pieces are missing (${s.holes && s.holes.length})`);
    if (leg.fit) check(!s.panX && !s.panY, `${name} leg ${leg.n}: the whole map fits the screen`);
    if (!leg.fit && leg.n >= 5) check(s.panX || s.panY, `${name} leg ${leg.n}: the map is bigger than the screen`);
    if (leg.fit) check(s.holes.every((h) => h.x > 20 && h.x < s.PW - 20 && h.y > 20 && h.y < vp.height - 20), `${name} leg ${leg.n}: every hole is on the screen`);
    if (shots && [0, 4, 9, 17, 20, 26, 29, 31, 33, 35].includes(leg.n)) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, `${name}-leg${leg.n}.png`) }); }
    for (const hole of s.holes) {
      pans += await bringIntoView(page, hole.i, vp.height);
      s = await state(page);
      let h = s.holes.find((q) => q.i === hole.i);
      const btn = s.btns.find((b) => b.type === h.type);
      check(!!btn, `${name} leg ${leg.n}: the shelf has a ${h.type}`);
      // Feil bit passer ikke (prøves én gang per strekning)
      const other = s.btns.find((b) => b.type !== h.type && s.counts[b.type] > 0);
      if (other && hole === s.holes[0]) {
        await drag(page, other.x, other.y, h.x, h.y + s.ts * 0.5);
        const after = (await state(page)).holes.find((q) => q.i === hole.i);
        check(!after.placed, `${name} leg ${leg.n}: a ${other.type} does not fit where a ${h.type} is missing`);
        await page.waitForTimeout(150);
      }
      if (leg.n === 1 && hole === s.holes[1]) {       // trykk på biten, så på hullet
        await page.mouse.click(btn.x, btn.y); await page.waitForTimeout(60);
        check((await state(page)).sel === h.type, `${name}: tapping a piece selects it`);
        await page.mouse.click(h.x, h.y);
      } else await drag(page, btn.x, btn.y, h.x, h.y + s.ts * 0.5);
      await page.waitForTimeout(80);
      s = await state(page); h = s.holes.find((q) => q.i === hole.i);
      check(h.placed, `${name} leg ${leg.n}: piece ${hole.i} (${hole.type}) was placed`);
      if (leg.rotate && (h.type === 'straight' || h.type === 'curve')) {
        check(!h.locked, `${name} leg ${leg.n}: the piece lies the wrong way at first`);
        for (let k = 0; k < 4 && !h.locked; k++) {
          pans += await bringIntoView(page, hole.i, vp.height);
          h = (await state(page)).holes.find((q) => q.i === hole.i);
          await page.mouse.click(h.x, h.y); await page.waitForTimeout(80);
          h = (await state(page)).holes.find((q) => q.i === hole.i);
        }
      }
      check(h.locked, `${name} leg ${leg.n}: piece ${hole.i} is in place`);
      if (shots && leg.n === 9 && hole === s.holes[2]) await page.screenshot({ path: path.join(shots, `${name}-leg9-building.png`) });
    }
    await page.waitForFunction(() => TH.game.L && TH.game.L.state === 'arrived' && TH.game.L.arriveT > 1.4, null, { timeout: 30000 }).catch(() => {});
    s = await state(page);
    check(s.state === 'arrived', `${name} leg ${leg.n}: the train arrives`);
    check(s.done >= leg.n + 1, `${name} leg ${leg.n}: is saved as done`);
    if (shots && [0, 7, 35].includes(leg.n)) await page.screenshot({ path: path.join(shots, `${name}-arrived${leg.n}.png`) });
    // neste strekning (grønn knapp), eller kartet etter den siste
    const r = Math.max(34, Math.min(60, vp.height * 0.12)), y = vp.height - r * 1.6;
    const lastLeg = leg.n === legs.length - 1;
    await page.mouse.click(lastLeg ? s.PW / 2 : s.PW / 2 + r * 0.9, y);
    await page.waitForTimeout(150);
    s = await state(page);
    if (lastLeg) check(s.scene === 'menu', name + ': after the last leg the map of the lines is shown');
    else check(s.scene === 'play' && s.state !== 'arrived', `${name} leg ${leg.n}: the green button goes on to the next leg`);
  }
  check(pans > 10, `${name}: the map had to be moved to find the holes (${pans} drags)`);
  if (shots) await page.screenshot({ path: path.join(shots, `${name}-menu-done.png`) });
  // Lagret: etter ny lasting er alt fortsatt gjort
  await page.reload(); await page.waitForTimeout(300);
  check(await page.evaluate(() => Object.keys(TH.game.S.done).length === TH.LEGS.length), name + ': progress is saved');
  // En strekning kan velges rett fra kartet over banene
  await page.evaluate(() => { const y = innerHeight; window.__h = y; });
  check(!errors.length, name + ': no errors ' + errors.join(' | '));
  await ctx.close();
}

(async () => {
  // Filene i sw.js må finnes, alle js-filer og taleklipp må være med, og talelistene må stemme.
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const f of fs.readdirSync(path.join(root, 'js'))) check(listed.includes('js/' + f), 'sw.js misses js/' + f);
  const voiceDir = path.join(root, 'voice');
  const voiceFiles = fs.existsSync(voiceDir) ? fs.readdirSync(voiceDir).filter((f) => f.endsWith('.mp3')) : [];
  require('../js/data.js'); require('../js/level.js');
  // Klipp som spillet bruker må finnes og være lagret for bruk uten nett. (Klipp som bare ligger i voice/
  // er ikke lyttet gjennom ennå: de tas i bruk med node tools/make-voice-piper.js --enable.)
  for (const k of globalThis.TH.VOICE_FILES) {
    check(voiceFiles.includes(k + '.mp3'), 'TH.VOICE_FILES names a missing clip ' + k);
    check(listed.includes('voice/' + k + '.mp3'), 'sw.js misses voice/' + k + '.mp3');
  }
  const phrases = require('./phrases.json');
  check(JSON.stringify(phrases) === JSON.stringify(globalThis.TH.PHRASES), 'tools/phrases.json matches TH.PHRASES (run node tools/phrases.js)');
  // Hver strekning har akkurat det den skal ha, og blir lik hver gang
  for (const leg of globalThis.TH.LEGS) {
    const lv = globalThis.TH.makeLevel(leg), again = globalThis.TH.makeLevel(leg), miss = lv.path.filter((t) => t.missing);
    check(miss.length === leg.miss, `leg ${leg.n}: ${leg.miss} missing pieces`);
    check((leg.need || []).every((ty) => miss.some((t) => t.type === ty)), `leg ${leg.n}: the new piece is among the missing ones`);
    check(JSON.stringify(lv.path) === JSON.stringify(again.path), `leg ${leg.n}: the same map every time`);
    const runs = lv.path.filter((t, i) => t.missing && lv.path[i - 1].missing).length;
    check(runs === (leg.pairs || 0), `leg ${leg.n}: ${leg.pairs || 0} places with two holes in a row (${runs})`);
    check(lv.path.every((t, i) => !(t.missing && lv.path[i - 1].missing && lv.path[i - 2].missing)), `leg ${leg.n}: never three holes in a row`);
    check(lv.path.every((t) => t.x >= 0 && t.x < lv.w && t.y >= 1 && t.y < lv.h), `leg ${leg.n}: the track stays on the map`);
    check(new Set(lv.path.map((t) => t.x + ',' + t.y)).size === lv.path.length, `leg ${leg.n}: the track never crosses itself`);
  }

  const srv = await serve(PORT);
  const browser = await chromium.launch();

  // Enhetens egen stemme: bare en norsk stemme skal brukes, aldri dansk eller engelsk.
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const voices = [{ name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Sara', lang: 'da-DK', localService: true },
        { name: 'Nora', lang: 'nb-NO', localService: true }];
      window.__spoken = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, addEventListener() {}, cancel() {}, resume() {}, paused: false,
        speak(u) { window.__spoken.push({ text: u.text, voice: u.voice && u.voice.name, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 50); } } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: function (t) { this.text = t; } });
    });
    await page.route('**/voice/*.mp3', (r) => r.abort());   // uten taleklipp: enhetens stemme tar over
    await page.goto(URL);
    await page.waitForTimeout(300);
    await page.mouse.click(422, 390 - 39);     // den grønne knappen
    await page.waitForTimeout(1500);
    const spoken = (await page.evaluate(() => window.__spoken)).filter((x) => x.text.trim());
    check(spoken.length >= 2 && spoken.some((x) => /Oslo til Drammen/.test(x.text)), 'the game says where the train is going ' + JSON.stringify(spoken.map((x) => x.text)));
    check(spoken.length > 0 && spoken.every((x) => x.voice === 'Nora' && x.lang === 'nb-NO'), 'device voice is always the Norwegian one ' + JSON.stringify(spoken));
    // lydknappen på kartet slår av talen
    await page.evaluate(() => TH.game.goMenu());
    await page.waitForTimeout(100);
    await page.mouse.click(844 - 34, 34);
    await page.waitForTimeout(100);
    check(await page.evaluate(() => TH.game.S.muted === true && TH.audio.isMuted()), 'the sound button mutes the game');
    // en strekning kan velges rett fra kartet
    // lista over banene kan dras: dra opp til den siste banen og ned igjen
    await drag(page, 200, 250, 200, 80); await drag(page, 200, 250, 200, 80); await drag(page, 200, 250, 200, 80);
    check(await page.evaluate(() => TH.game.scene === 'menu' && TH.game.menuScroll > 100), 'the list of lines can be dragged');
    if (shots) await page.screenshot({ path: path.join(shots, 'menu-scrolled.png') });
    for (let i = 0; i < 6; i++) await drag(page, 200, 100, 200, 280);
    check(await page.evaluate(() => TH.game.scene === 'menu' && TH.game.menuScroll === 0), 'dragging the list does not start a leg');
    await page.mouse.click(844 * 0.5, 390 * 0.15 + (390 - 390 * 0.15 - 78) / 3.2 * 1.55);
    await page.waitForTimeout(150);
    check(await page.evaluate(() => TH.game.scene === 'play' && TH.game.L.spec.line === 1), 'a leg can be chosen from the map');
    // Telefon på høykant: spillet ber om å snu skjermen
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    if (shots) await page.screenshot({ path: path.join(shots, 'portrait.png') });
    await ctx.close();
  }

  // Taleklippene: spillet laster alle klippene det skal bruke, og sier dem i stedet for enhetens stemme.
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.__spoken = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], addEventListener() {}, cancel() {}, resume() {}, paused: false,
        speak(u) { if (u.text.trim()) window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 50); } } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: function (t) { this.text = t; } });
    });
    await page.goto(URL);
    await page.waitForTimeout(300);
    await page.mouse.click(820, 200);          // første trykk starter lyden og laster klippene
    await page.waitForFunction(() => TH.VOICE_FILES.every((k) => TH.audio.hasVoice(k)), null, { timeout: 20000 }).catch(() => {});
    const missing = await page.evaluate(() => TH.VOICE_FILES.filter((k) => !TH.audio.hasVoice(k)));
    check(!missing.length, 'every voice clip loads ' + missing.join(','));
    check(await page.evaluate(() => Object.keys(TH.PHRASES).every((k) => TH.VOICE_FILES.includes(k))), 'every phrase has a voice clip');
    await page.evaluate(() => TH.game.startLeg(3));
    await page.waitForTimeout(400);
    check(await page.evaluate(() => TH.audio.nowSaying() === 'hello' && !window.__spoken.length), 'the clips are used instead of the device voice');
    await ctx.close();
  }

  await playAll(browser, { width: 844, height: 390 }, 'phone');
  await playAll(browser, { width: 667, height: 375 }, 'small-phone');
  await playAll(browser, { width: 1180, height: 820 }, 'tablet');

  // Uten nett
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await page.goto(URL);
    await page.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 15000 });
    await page.waitForTimeout(800);
    await ctx.setOffline(true);
    await page.reload().catch(() => {});
    await page.waitForTimeout(500);
    const ok = await page.evaluate(() => typeof TH !== 'undefined' && !!TH.game && TH.game.scene === 'menu').catch(() => false);
    check(ok, 'the game starts without network');
    const keys = await page.evaluate(() => caches.keys());
    check(keys.length && keys.every((k) => k.startsWith('toghjelperen-')), 'only its own cache ' + keys);
    await ctx.close();
  }

  await browser.close(); srv.close();
  console.log(fail.length ? `${fail.length} CHECKS FAILED` : 'ALL CHECKS PASSED');
  process.exit(fail.length ? 1 : 0);
})();
