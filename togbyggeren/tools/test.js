// Automatisk test av Togbyggeren: spiller gjennom alle oppdragene med ekte trykk og dra
// (bygge toget, kjøre passasjerer, fikse sporet, stasjon, sporveksel, stein, bro og melk, tømmer og planker, fri lek),
// prøver «Hvordan virker det?», sjekker at alt virker offline, og tar skjermbilder.
// Bruk: node tools/test.js [mappe-for-skjermbilder]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } else if (process.env.VERBOSE) console.log('ok  ', msg); };
const wait = (p, ms) => p.waitForTimeout(ms);

(async () => {
  // Filene i sw.js må finnes, og alle taleklipp i voice/ må være med i sw.js og i TB.VOICE_FILES.
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]).filter(Boolean);
  for (const f of listed) check(fs.existsSync(path.join(root, f)), 'sw.js lists missing file ' + f);
  for (const f of fs.readdirSync(path.join(root, 'js'))) check(listed.includes('js/' + f), 'sw.js misses js/' + f);
  const voiceDir = path.join(root, 'voice');
  const voiceFiles = fs.existsSync(voiceDir) ? fs.readdirSync(voiceDir).filter((f) => f.endsWith('.mp3')) : [];
  for (const f of voiceFiles) check(listed.includes('voice/' + f), 'sw.js misses voice/' + f);
  const dataSrc = fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8');
  for (const f of voiceFiles) check(dataSrc.includes("'" + f.replace('.mp3', '') + "'"), 'TB.VOICE_FILES misses ' + f);
  const phrases = require('./phrases.json');
  check(dataSrc.match(/TB\.PHRASES = \{([\s\S]*?)\n\};/)[1].split('\n').filter((l) => /^\s+\w+:/.test(l)).length === Object.keys(phrases).length, 'tools/phrases.json matches TB.PHRASES');

  const srv = await serve(8143);
  const browser = await chromium.launch();

  // Enhetens egen stemme: bare en norsk stemme skal brukes, aldri dansk eller engelsk.
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      const voices = [{ name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Sara', lang: 'da-DK', localService: true },
        { name: 'Nora', lang: 'nb-NO', localService: true }];
      window.__spoken = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => voices, addEventListener() {}, cancel() {}, resume() {}, paused: false,
        speak(u) { window.__spoken.push({ text: u.text, voice: u.voice && u.voice.name, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 50); } } });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: function (t) { this.text = t; } });
    });
    await page.goto('http://localhost:8143/index.html');
    await wait(page, 400);
    await page.mouse.click(590, 410);
    await wait(page, 300);
    const key = await page.evaluate(() => Object.keys(TB.PHRASES)[0]);
    await page.evaluate((k) => TB.audio.say(k), key);
    await wait(page, 600);
    const spoken = (await page.evaluate(() => window.__spoken)).filter((x) => x.text.trim());
    check(spoken.length >= 1, 'device voice speaks the phrases');
    check(spoken.length > 0 && spoken.every((x) => x.voice === 'Nora' && x.lang === 'nb-NO'), 'device voice is always the Norwegian one ' + JSON.stringify(spoken));
    await ctx.close();
  }
  // Alle oppdragene er åpne fra start (i en egen, ny økt).
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8143/index.html');
    await wait(page, 400);
    await page.mouse.click(590, 410);
    await wait(page, 300);
    const pt = await page.evaluate(() => {
      const { W, H, safe } = TB.ui.V; const bh = Math.max(54, Math.min(84, Math.min(W, H) * 0.12)), top = safe.top + 10;
      const x0 = safe.left + 16, x1 = W - safe.right - 16, y0 = top + bh + 14, y1 = H - safe.bottom - 16;
      const cw = (x1 - x0 - 28) / 3, ch = (y1 - y0 - 28) / 3;
      return { x: x0 + 2 * (cw + 14) + cw / 2, y: y0 + 2 * (ch + 14) + ch / 2 };
    });
    await page.mouse.click(pt.x, pt.y); await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene === 'world' && TB.S.cur === 8), 'mission 9 is open from the start');
    // et passasjeroppdrag uten å ha bygget toget: toget får en personvogn
    await page.evaluate(() => TB.world.goMission(1));
    check(await page.evaluate(() => TB.S.trains[0].wagons.some((w) => w.type === 'person')), 'mission 2 gets a passenger wagon');
    await ctx.close();
  }

  // Steinoppdraget for et barn som hopper rett dit: godsvogn kobles på, spaken blinker, og tog-knappen blinker hvis vogna mangler.
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8143/index.html');
    await wait(page, 400);
    await page.mouse.click(590, 410);
    await wait(page, 300);
    await page.evaluate(() => TB.world.goMission(5));
    await wait(page, 300);
    check(await page.evaluate(() => TB.S.trains[0].wagons.some((w) => w.type === 'gods')), 'mission 6 gets a freight wagon');
    await page.evaluate(() => { TB.ui.timeScale = 4; });
    let urged = false;
    for (let k = 0; k < 60 && !urged; k++) { await wait(page, 100); urged = await page.evaluate(() => !!TB.world.switchUrge); }
    check(urged, 'the switch to the mine blinks when the train comes');
    const sw = await page.evaluate(() => TB.world.switchUrge);
    check(sw && sw.col === 9 && sw.row === 4, 'it is the switch below the mine ' + JSON.stringify(sw));
    await page.evaluate(() => { const p = TB.S.board[4][9]; p.state = 1 - p.state; });
    let won = false;
    for (let k = 0; k < 80 && !won; k++) { await wait(page, 150); won = await page.evaluate(() => TB.world.stats().won); }
    check(won, 'mission 6 done after following the hints');
    // uten godsvogn: tog-knappen blinker når toget står ved gruva
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.startMission(5, true); TB.S.trains[0].wagons = TB.S.trains[0].wagons.filter((w) => w.type !== 'gods'); TB.S.board[4][9].state = 1; TB.ui.timeScale = 4; });
    let shop = false;
    for (let k = 0; k < 80 && !shop; k++) { await wait(page, 150); shop = await page.evaluate(() => TB.world.shopUrge === 'gods'); }
    check(shop, 'the train button blinks when the freight wagon is missing');
    await ctx.close();
  }

  const sizes = [['ipad-land', 1180, 820], ['phone-land', 844, 390], ['ipad-port', 820, 1180], ['phone-port', 390, 844]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8143/index.html');
    await wait(page, 500);
    if (shots) await page.screenshot({ path: `${shots}/${name}-00-title.png` });
    await page.mouse.click(w / 2, h / 2);
    await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene) === 'missions', name + ': title -> mission menu');
    if (shots) await page.screenshot({ path: `${shots}/${name}-01-menu.png` });

    // menyen: kortene ligger i et rutenett 3 x 3
    const card = (i) => page.evaluate((i) => {
      const { W, H, safe } = TB.ui.V; const bh = Math.max(54, Math.min(84, Math.min(W, H) * 0.12)), top = safe.top + 10;
      const x0 = safe.left + 16, x1 = W - safe.right - 16, y0 = top + bh + 14, y1 = H - safe.bottom - 16;
      const cw = (x1 - x0 - 28) / 3, ch = (y1 - y0 - 28) / 3;
      return { x: x0 + (i % 3) * (cw + 14) + cw / 2, y: y0 + Math.floor(i / 3) * (ch + 14) + ch / 2 };
    }, i);
    let pt = await card(0);
    await page.mouse.click(pt.x, pt.y); await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene) === 'shop', name + ': mission 1 opens the workshop');
    if (name === 'phone-port') {
      // telefon på høykant: jernbanen ber om å snu skjermen
      await page.evaluate(() => TB.ui.go('world')); await wait(page, 200);
      check(await page.evaluate(() => TB.world.layout().rotate), name + ': asks to rotate');
      if (shots) await page.screenshot({ path: `${shots}/${name}-02-rotate.png` });
      check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
      await ctx.close();
      continue;
    }

    // ---------- Oppdrag 1: bygg toget ----------
    const tray = await page.evaluate(() => {
      const { W, H, safe } = TB.ui.V; const gy = H * 0.6; const trayY = gy + 40, trayH = H - safe.bottom - trayY - 10;
      const rowH = Math.min(trayH / 2 - 6, 120); const n = 6;
      const iw = Math.min((W - safe.left - safe.right - 40) / n - 10, rowH * 1.5);
      const ix = (W - (iw + 10) * n + 10) / 2;
      const cy = trayY + rowH + 14, cs = Math.min(rowH * 0.8, (W - 40) / 8 - 12), cx = (W - (cs + 12) * 8 + 12) / 2;
      return { xs: [...Array(n)].map((_, i) => ix + i * (iw + 10) + iw / 2), y: trayY + rowH / 2, cs, cx, cy };
    });
    const bh = Math.max(54, Math.min(84, Math.min(w, h) * 0.12));
    const doneBtn = { x: 10 + bh / 2, y: 10 + bh / 2 };
    await page.mouse.click(doneBtn.x, doneBtn.y); await wait(page, 200);
    check(await page.evaluate(() => TB.ui.scene) === 'shop', name + ': cannot finish mission 1 without a passenger car');
    await page.mouse.click(tray.xs[1], tray.y); await wait(page, 120);
    check(await page.evaluate(() => TB.S.trains[0].loco.type) === 'el', name + ': locomotive changed to electric');
    await page.mouse.click(tray.xs[0], tray.y); await wait(page, 120);
    await page.mouse.click(tray.xs[5], tray.y); await wait(page, 120);
    check(await page.evaluate(() => TB.S.trains[0].wagons.some((x) => x.type === 'person')), name + ': passenger car added');
    await page.mouse.click(tray.cx + 2 * (tray.cs + 12) + tray.cs / 2, tray.cy + tray.cs / 2); await wait(page, 120);
    check(await page.evaluate(() => TB.S.trains[0].wagons[0].color) === '#3BAA4A', name + ': passenger car painted green');
    if (shots) await page.screenshot({ path: `${shots}/${name}-02-shop.png` });
    await page.mouse.click(doneBtn.x, doneBtn.y); await wait(page, 600);
    check(await page.evaluate(() => TB.ui.scene === 'world' && !!TB.world.overlay), name + ': mission 1 done');
    if (shots) await page.screenshot({ path: `${shots}/${name}-03-done.png` });

    // «Du klarte det»: knappene
    const ov = await page.evaluate(() => {
      const { W, H } = TB.ui.V; const pw = Math.min(W * 0.8, 560), ph = Math.min(H * 0.7, 380), py = (H - ph) / 2;
      const bw = pw * 0.36, bhh = ph * 0.34, by = py + ph * 0.56;
      return { next: { x: W / 2 - bw / 2 - pw * 0.04, y: by + bhh / 2 }, stay: { x: W / 2 + pw * 0.04 + bw / 2, y: by + bhh / 2 } };
    });
    await page.mouse.click(ov.next.x, ov.next.y); await wait(page, 300);
    check(await page.evaluate(() => TB.S.cur) === 1 && await page.evaluate(() => !TB.world.overlay), name + ': next goes to mission 2');

    const L = await page.evaluate(() => { const L = TB.world.layout(); return { T: L.T, bx: L.bx, by: L.by }; });
    const cell = (c, r) => ({ x: L.bx + (c + 0.5) * L.T, y: L.by + (r + 0.5) * L.T });
    const waitDone = async (ms) => {
      for (let i = 0; i < ms / 150; i++) { await wait(page, 150); if (await page.evaluate(() => !!TB.world.overlay)) return true; }
      return false;
    };

    // ---------- Oppdrag 2: kjør passasjerer (ingen bygging ennå) ----------
    check(await page.evaluate(() => TB.world.mode) === 'drive', name + ': mission 2 starts in drive mode');
    await page.evaluate(() => { TB.ui.timeScale = 6; });
    const okPass = await waitDone(15000);
    check(okPass, name + ': mission 2 done (passengers to the playground)');
    if (shots) await page.screenshot({ path: `${shots}/${name}-04-pass.png` });
    await page.evaluate(() => { TB.ui.timeScale = 1; });
    // fortsett her: flagget skal være der etterpå
    await page.mouse.click(ov.stay.x, ov.stay.y); await wait(page, 200);
    check(await page.evaluate(() => !TB.world.overlay && TB.S.cur === 1), name + ': stay keeps playing mission 2');
    await page.evaluate(() => TB.world.nextMission()); await wait(page, 200);

    // ---------- byggehjelpere ----------
    const slot = (id) => page.evaluate((id) => {
      const L = TB.world.layout(), P = L.pal, list = TB.world.mission().pal.concat(['clear']), n = list.length, i = list.indexOf(id);
      if (!L.portrait) { const col = i % P.cols, row = Math.floor(i / P.cols), rowsN = Math.ceil(n / P.cols); const y0 = P.y + (P.h - rowsN * P.item) / 2; return { x: P.x + col * P.item + P.item / 2, y: y0 + row * P.item + P.item / 2 }; }
      const per = Math.ceil(n / P.rows), col = i % per, row = Math.floor(i / per); const x0 = P.x + (P.w - per * P.item) / 2; return { x: x0 + col * P.item + P.item / 2, y: P.y + row * P.item + P.item / 2 };
    }, id);
    const dragTo = async (from, to) => {
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
      await page.mouse.move(to.x, to.y, { steps: 5 }); await page.mouse.up(); await wait(page, 120);
    };
    const piece = (c, r) => page.evaluate(([c, r]) => TB.S.board[r][c], [c, r]);
    const build = () => page.evaluate(() => TB.world.setMode('build'));
    const drive = () => page.evaluate(() => TB.world.setMode('drive'));

    // ---------- Oppdrag 3: fiks sporet med rette skinner og svinger ----------
    check(await page.evaluate(() => TB.S.cur) === 2, name + ': mission 3');
    check(await page.evaluate(() => JSON.stringify(TB.world.mission().pal)) === JSON.stringify(['rett', 'sving', 'eraser']), name + ': mission 3 only has straight, curve and eraser');
    await build();
    // en sving på elva går ikke
    await dragTo(await slot('sving'), cell(6, 2));
    check(!(await piece(6, 2)), name + ': curve on the river is refused');
    // trykk for å snu, viskelær
    await dragTo(await slot('sving'), cell(3, 3));
    const before = JSON.stringify((await piece(3, 3)).routes);
    await page.mouse.click(cell(3, 3).x, cell(3, 3).y); await wait(page, 120);
    check(JSON.stringify((await piece(3, 3)).routes) !== before, name + ': tap rotates a piece');
    await page.mouse.click((await slot('eraser')).x, (await slot('eraser')).y); await wait(page, 80);
    await page.mouse.click(cell(3, 3).x, cell(3, 3).y); await wait(page, 120);
    check(!(await piece(3, 3)), name + ': eraser removes a piece');
    await page.mouse.click((await slot('eraser')).x, (await slot('eraser')).y); await wait(page, 80);
    await dragTo(await slot('rett'), cell(8, 4));
    await dragTo(await slot('sving'), cell(7, 4));
    await dragTo(await slot('sving'), cell(7, 8));
    check(await page.evaluate(() => TB.track.openEnds(TB.S.board).length) === 0, name + ': loop repaired, no open ends');
    if (shots) await page.screenshot({ path: `${shots}/${name}-05-repair.png` });
    await drive(); await page.evaluate(() => { TB.ui.timeScale = 6; });
    check(await waitDone(20000), name + ': mission 3 done');
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 4: stasjon ved lekeplassen ----------
    check(await page.evaluate(() => TB.S.cur) === 3, name + ': mission 4');
    await build();
    await dragTo(await slot('stasjon'), cell(7, 5));
    let p = await piece(7, 5);
    check(p && p.kind === 'station' && p.routes[0].includes(0) && p.routes[0].includes(2), name + ': station placed by the playground');
    await drive(); await page.evaluate(() => { TB.ui.timeScale = 6; });
    check(await waitDone(20000), name + ': mission 4 done');
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 5: sporveksel til gruva ----------
    check(await page.evaluate(() => TB.S.cur) === 4, name + ': mission 5');
    await build();
    await dragTo(await slot('veksel_h'), cell(9, 4));   // slippes oppå den rette skinna og bytter den ut
    p = await piece(9, 4);
    check(p && p.routes.length === 2, name + ': switch replaces the straight piece');
    await drive();
    await page.mouse.click(cell(9, 4).x, cell(9, 4).y); await wait(page, 100);
    check((await piece(9, 4)).state === 1, name + ': tap on the switch lever changes the way');
    if (shots) await page.screenshot({ path: `${shots}/${name}-06-switch.png` });
    await page.evaluate(() => { TB.ui.timeScale = 6; });
    check(await waitDone(20000), name + ': mission 5 done (passengers to the mine)');
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 6: stein i godsvogn ----------
    check(await page.evaluate(() => TB.S.cur) === 5, name + ': mission 6');
    await page.evaluate(() => TB.ui.go('shop')); await wait(page, 150);
    await page.mouse.click(tray.xs[3], tray.y); await wait(page, 120);
    await page.mouse.click(doneBtn.x, doneBtn.y); await wait(page, 300);
    check(await page.evaluate(() => TB.S.trains[0].wagons.some((x) => x.type === 'gods')), name + ': freight car added for mission 6');
    await page.mouse.click(cell(9, 4).x, cell(9, 4).y); await wait(page, 100);
    await page.evaluate(() => { TB.ui.timeScale = 6; });
    check(await waitDone(20000), name + ': mission 6 done (stone to town)');
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 7: bro og melk ----------
    check(await page.evaluate(() => TB.S.cur) === 6, name + ': mission 7');
    await build();
    await dragTo(await slot('rett'), cell(6, 6));
    p = await piece(6, 6);
    check(p && p.routes[0].includes(1) && p.routes[0].includes(3), name + ': bridge built over the river');
    await page.evaluate(() => TB.ui.go('shop')); await wait(page, 150);
    await page.mouse.click(tray.xs[4], tray.y); await wait(page, 120);
    await page.mouse.click(doneBtn.x, doneBtn.y); await wait(page, 300);
    await drive();
    await page.mouse.click(cell(7, 6).x, cell(7, 6).y); await wait(page, 100);
    await page.evaluate(() => { TB.ui.timeScale = 6; });
    check(await waitDone(25000), name + ': mission 7 done (milk to town)');
    if (shots) await page.screenshot({ path: `${shots}/${name}-07-milk.png` });
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 8: tømmer -> sagbruk -> planker -> by ----------
    check(await page.evaluate(() => TB.S.cur) === 7, name + ': mission 8');
    check(await page.evaluate(() => TB.world.mission().pal.includes('stopp') && TB.world.mission().pal.includes('veksel_v')), name + ': mission 8 adds buffer and left switch');
    await build();
    await dragTo(await slot('stopp'), cell(3, 1));
    check(await page.evaluate(() => TB.S.board[1][3] && TB.S.board[1][3].kind === 'end'), name + ': buffer stop placed');
    await page.evaluate(() => {
      // tømmeret kjøres til sagbruket av et pendeltog, og plankene kjøres til byen
      TB.S.sag.logs = 0; TB.S.sag.stock = 0;
      TB.world.stationStop(0, 10, 5);
    });
    await drive();
    await page.evaluate(() => { TB.S.trains[0].wagons.find((x) => x.type === 'gods').cargo = 'tommer'; TB.world.receive('S', 'tommer'); TB.ui.timeScale = 6; });
    let planks = false;
    for (let i = 0; i < 40 && !planks; i++) { await wait(page, 150); planks = await page.evaluate(() => TB.S.sag.stock > 0); }
    check(planks, name + ': sawmill turns logs into planks');
    await page.evaluate(() => { TB.S.trains[0].wagons.find((x) => x.type === 'gods').cargo = 'planker'; TB.world.stationStop(0, 10, 5); });
    check(await waitDone(5000), name + ': mission 8 done (planks to town)');
    check(await page.evaluate(() => TB.S.town.level) >= 1, name + ': town grew');
    await page.evaluate(() => { TB.ui.timeScale = 1; TB.world.overlay = null; TB.world.nextMission(); });

    // ---------- Oppdrag 9: fri lek ----------
    check(await page.evaluate(() => TB.S.cur) === 8, name + ': free play');
    check(await page.evaluate(() => TB.world.mission().pal.includes('kryss')), name + ': free play has crossings');
    check(await page.evaluate(() => !!TB.S.board[1][3]), name + ': free play keeps the railway from mission 8');
    await page.evaluate(() => TB.ui.go('shop')); await wait(page, 150);
    await page.mouse.click(10 + bh * 1.4 + bh * 1.15 + bh / 2, 10 + bh / 2); await wait(page, 150);
    check(await page.evaluate(() => TB.S.trains.length) === 2, name + ': a second train can be made in free play');
    await page.mouse.click(doneBtn.x, doneBtn.y); await wait(page, 300);
    check(await page.evaluate(() => TB.S.trains.every((t) => !!t.pos)), name + ': both trains are on the track');
    if (shots) await page.screenshot({ path: `${shots}/${name}-08-free.png` });
    // snu-knappen
    const head0 = await page.evaluate(() => JSON.stringify(TB.world.carPoses(0)[0]));
    await page.evaluate(() => TB.world.reverseTrain(0));
    check(await page.evaluate(() => JSON.stringify(TB.world.carPoses(0)[0])) !== head0, name + ': reverse turns the train');

    // menyen viser stjerner og alt er åpent
    await page.evaluate(() => TB.ui.go('missions')); await wait(page, 200);
    check(await page.evaluate(() => TB.S.done.filter(Boolean).length) === 8, name + ': 8 missions done');
    if (shots) await page.screenshot({ path: `${shots}/${name}-09-menu-done.png` });
    // gå tilbake til oppdrag 3: skinnene derfra er lagret
    pt = await card(2);
    await page.mouse.click(pt.x, pt.y); await wait(page, 200);
    check(await page.evaluate(() => TB.S.cur === 2 && !!TB.S.board[4][8]), name + ': earlier mission resumes with its track');

    // Hvordan virker det: alle seks, bla gjennom stegene
    await page.evaluate(() => TB.ui.go('explain'));
    await wait(page, 200);
    if (shots && name === 'ipad-land') await page.screenshot({ path: `${shots}/${name}-10-explain-menu.png` });
    for (const id of ['damp', 'el', 'veksel', 'bom', 'hjul', 'sag']) {
      await page.evaluate((id) => TB.explain.open(id), id);
      for (let s = 0; s < 4; s++) { await page.evaluate(() => TB.explain.step(1)); await wait(page, 100); }
      const st = await page.evaluate(() => TB.explain.cur);
      check(st && st.step === st.steps, name + ': explain ' + id + ' reaches last step');
    }
    await page.evaluate(() => { TB.explain.open('bom'); TB.explain.cur.train = { y: -200 }; });
    let bomClosed = false;
    for (let i = 0; i < 30 && !bomClosed; i++) { await wait(page, 100); bomClosed = await page.evaluate(() => TB.explain.cur.k > 0.8); }
    check(bomClosed, name + ': explain crossing closes the barrier');
    await page.evaluate(() => TB.ui.go('world'));

    // lagring overlever omlasting, og spillet virker offline
    await page.evaluate(() => TB.ui.save(true));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await wait(page, 1200);
    await ctx.setOffline(true);
    await page.reload();
    await wait(page, 800);
    check(await page.evaluate(() => TB.S.done.filter(Boolean).length) === 8, name + ': progress saved across reload (offline)');
    await page.mouse.click(w / 2, h / 2); await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene) === 'missions', name + ': game starts offline');
    check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? `${fail.length} CHECKS FAILED` : 'ALL CHECKS PASSED');
  process.exit(fail.length ? 1 : 0);
})();
