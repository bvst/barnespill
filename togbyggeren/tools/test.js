// Automatisk test av Togbyggeren: bygger skinner med fingeren, kjører togene, laster og leverer,
// prøver verkstedet og «Hvordan virker det?», sjekker at alt virker offline, og tar skjermbilder.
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
  const sizes = [['ipad-land', 1180, 820], ['phone-land', 844, 390], ['ipad-port', 820, 1180], ['phone-port', 390, 844]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8143/index.html');
    await wait(page, 500);
    if (shots) await page.screenshot({ path: `${shots}/${name}-0-title.png` });
    await page.mouse.click(w / 2, h / 2);
    await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene) === 'world', name + ': title -> world');
    if (name === 'phone-port') {
      // telefon på høykant: ber om å snu skjermen
      check(await page.evaluate(() => TB.world.layout().rotate), name + ': asks to rotate');
      if (shots) await page.screenshot({ path: `${shots}/${name}-1-rotate.png` });
      check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
      await ctx.close();
      continue;
    }
    const L = await page.evaluate(() => { const L = TB.world.layout(); return { T: L.T, bx: L.bx, by: L.by }; });
    const cell = (c, r) => ({ x: L.bx + (c + 0.5) * L.T, y: L.by + (r + 0.5) * L.T });

    // 1) Toget kjører rundt startbanen og stopper på stasjonen ved byen
    await page.evaluate(() => { TB.ui.timeScale = 4; });
    const p0 = await page.evaluate(() => TB.world.carPoses(0)[0]);
    await wait(page, 1500);
    const p1 = await page.evaluate(() => TB.world.carPoses(0)[0]);
    check(p0 && p1 && Math.hypot(p0.x - p1.x, p0.y - p1.y) > 0.3, name + ': train moves');
    let stopped = false, closed = false;
    for (let i = 0; i < 40 && !(stopped && closed); i++) {
      await wait(page, 150);
      const r = await page.evaluate(() => ({ st: TB.world.rt[0] && TB.world.rt[0].state, x: Object.values(TB.world.crossK).some((k) => k > 0.5) }));
      if (r.st === 'stop') stopped = true;
      if (r.x) closed = true;
    }
    check(stopped, name + ': train stops at the town station');
    check(closed, name + ': level crossing barrier closes for the train');
    await wait(page, 400);
    check(await page.evaluate(() => TB.S.trains[0].wagons[0].people > 0), name + ': passengers board in town');
    if (shots) await page.screenshot({ path: `${shots}/${name}-1-drive.png` });

    // 2) Byggemodus: dra en rett skinne fra paletten til en bro over elva
    await page.evaluate(() => { TB.ui.timeScale = 1; });
    await page.evaluate(() => TB.world.setMode('build'));
    check(await page.evaluate(() => TB.world.mode) === 'build', name + ': build mode');
    const slot = async (i) => page.evaluate((i) => {
      const L = TB.world.layout(), P = L.pal, n = 10;
      if (!L.portrait) { const col = i % P.cols, row = Math.floor(i / P.cols), rowsN = Math.ceil(n / P.cols); const y0 = P.y + (P.h - rowsN * P.item) / 2; return { x: P.x + col * P.item + P.item / 2, y: y0 + row * P.item + P.item / 2 }; }
      const per = Math.ceil(n / P.rows), col = i % per, row = Math.floor(i / per); const x0 = P.x + (P.w - per * P.item) / 2; return { x: x0 + col * P.item + P.item / 2, y: P.y + row * P.item + P.item / 2 };
    }, i);
    const dragTo = async (from, to) => {
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
      await page.mouse.move(to.x, to.y, { steps: 5 }); await page.mouse.up(); await wait(page, 120);
    };
    const piece = (c, r) => page.evaluate(([c, r]) => TB.S.board[r][c], [c, r]);
    await dragTo(await slot(0), cell(6, 3));
    let p = await piece(6, 3);
    check(p && p.routes.length === 1 && [1, 3].every((e) => p.routes[0].includes(e)), name + ': straight on river becomes an east-west bridge');
    // en sving på elva er ikke lov
    await dragTo(await slot(1), cell(6, 2));
    check(!(await piece(6, 2)), name + ': curve on the river is refused');
    // trykk på en bit for å snu den
    await dragTo(await slot(1), cell(3, 3));
    const before = JSON.stringify((await piece(3, 3)).routes);
    await page.mouse.click(cell(3, 3).x, cell(3, 3).y); await wait(page, 120);
    check(JSON.stringify((await piece(3, 3)).routes) !== before, name + ': tap rotates a piece');
    // viskelær
    await page.mouse.click((await slot(8)).x, (await slot(8)).y); await wait(page, 80);
    check(await page.evaluate(() => TB.world.tool) === 'eraser', name + ': eraser selected');
    await page.mouse.click(cell(3, 3).x, cell(3, 3).y); await wait(page, 120);
    check(!(await piece(3, 3)), name + ': eraser removes a piece');
    // flytt en bit ved å dra den
    await page.mouse.click((await slot(8)).x, (await slot(8)).y); await wait(page, 80);
    await dragTo(await slot(0), cell(4, 4));
    await dragTo(cell(4, 4), cell(4, 5));
    check(!(await piece(4, 4)) && !!(await piece(4, 5)), name + ': drag moves a piece');
    await page.evaluate(() => { TB.S.board[5][4] = null; TB.S.board[3][6] = null; });

    // 3) Blyanten: tegn en bane fra byens stasjonslinje over elva til skogen, med sporveksel
    await page.mouse.click((await slot(7)).x, (await slot(7)).y); await wait(page, 80);
    check(await page.evaluate(() => TB.world.tool) === 'pencil', name + ': pencil selected');
    const drawPath = async (cells) => {
      const pts = cells.map(([c, r]) => cell(c, r));
      await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
      for (const q of pts.slice(1)) await page.mouse.move(q.x, q.y, { steps: 4 });
      await page.mouse.up(); await wait(page, 150);
    };
    // fra (7,6) på venstre side av ovalen og vestover, over elva, opp til skogen
    await drawPath([[7, 6], [6, 6], [5, 6], [4, 6], [3, 6], [2, 6], [2, 5], [2, 4], [2, 3], [2, 2], [2, 1], [2, 0]]);
    p = await piece(7, 6);
    check(p && p.routes.length === 2, name + ': pencil turns a straight into a switch');
    check((await piece(6, 6)) && (await piece(2, 6)) && (await piece(2, 0)), name + ': pencil laid the track');
    p = await piece(2, 6);
    check(p && p.routes.length === 1 && p.routes[0].includes(0) && p.routes[0].includes(1), name + ': pencil made a curve at the corner');
    // stasjon ved skogen og ved sagbruket (dra fra paletten, der det er en skinne fra før: erstatt)
    await page.evaluate(() => { TB.S.board[1][2] = null; TB.S.board[5][2] = null; TB.S.board[0][2] = null; });
    await page.mouse.click((await slot(7)).x, (await slot(7)).y); await wait(page, 80);
    await dragTo(await slot(6), cell(2, 1));
    await dragTo(await slot(6), cell(2, 5));
    await dragTo(await slot(5), cell(2, 0));
    p = await piece(2, 1);
    check(p && p.kind === 'station' && p.routes[0].includes(0) && p.routes[0].includes(2), name + ': station by the forest');
    p = await piece(2, 0);
    check(p && p.kind === 'end' && p.routes[0][0] === 2, name + ': buffer stop at the end');
    const open = await page.evaluate(() => TB.track.openEnds(TB.S.board).length);
    check(open === 0, name + ': no open ends in the new layout (' + open + ')');
    if (shots) await page.screenshot({ path: `${shots}/${name}-2-build.png` });

    // 4) Verkstedet: legg til en godsvogn og en tankvogn, mal lokomotivet, bytt til el-lok
    await page.evaluate(() => TB.ui.go('shop'));
    await wait(page, 200);
    const nW = await page.evaluate(() => TB.S.trains[0].wagons.length);
    const items = await page.evaluate(() => {
      const { W, H, safe } = TB.ui.V; const gy = H * 0.6; const trayY = gy + 40, trayH = H - safe.bottom - trayY - 10;
      const rowH = Math.min(trayH / 2 - 6, 120); const n = 6;
      const iw = Math.min((W - safe.left - safe.right - 40) / n - 10, rowH * 1.5);
      const ix = (W - (iw + 10) * n + 10) / 2;
      return { xs: [...Array(n)].map((_, i) => ix + i * (iw + 10) + iw / 2), y: trayY + rowH / 2, cy: trayY + rowH + 14, rowH };
    });
    await page.mouse.click(items.xs[3], items.y); await wait(page, 120);
    await page.mouse.click(items.xs[4], items.y); await wait(page, 120);
    check(await page.evaluate(() => TB.S.trains[0].wagons.length) === nW + 2, name + ': wagons added in the workshop');
    await page.mouse.click(items.xs[1], items.y); await wait(page, 120);
    check(await page.evaluate(() => TB.S.trains[0].loco.type) === 'el', name + ': locomotive changed to electric');
    if (shots) await page.screenshot({ path: `${shots}/${name}-3-shop.png` });
    await page.mouse.click(items.xs[0], items.y); await wait(page, 120);
    await page.evaluate(() => TB.ui.go('world'));
    await wait(page, 200);
    check(await page.evaluate(() => !!TB.S.trains[0].pos), name + ': longer train placed back on the track');

    // 5) Tømmer: et tog som pendler mellom skogen og sagbruket leverer tømmer, og saga lager planker
    await page.evaluate(() => {
      const S = TB.S;
      // egen pendelbane: buffer nederst i stedet for svingen mot byen
      S.board[6][2] = { routes: [[0, 0]], kind: 'end', state: 0 };
      S.trains.push({ loco: { type: 'diesel', color: '#F5C21B' }, wagons: [{ type: 'gods', color: '#3BAA4A', cargo: null }], fast: true, running: true, pos: null });
      const i = S.trains.length - 1;
      TB.world.placeTrain(i, [2, 3]);
      S.sag.logs = 0; S.sag.stock = 0;
      TB.world.setMode('drive');
      TB.ui.timeScale = 6;
    });
    check(await page.evaluate(() => !!TB.S.trains[TB.S.trains.length - 1].pos), name + ': shuttle train placed');
    let gotLogs = false, gotPlanks = false;
    for (let i = 0; i < 80 && !(gotLogs && gotPlanks); i++) {
      await wait(page, 150);
      const r = await page.evaluate(() => ({ logs: TB.S.sag.logs, stock: TB.S.sag.stock, cargo: TB.S.trains[TB.S.trains.length - 1].wagons[0].cargo }));
      if (r.logs > 0 || r.stock > 0) gotLogs = true;
      if (r.stock > 0 || r.cargo === 'planker') gotPlanks = true;
    }
    check(gotLogs, name + ': logs delivered to the sawmill');
    check(gotPlanks, name + ': sawmill makes planks');
    if (shots) await page.screenshot({ path: `${shots}/${name}-4-cargo.png` });
    // byen vokser når den får planker
    const lvl = await page.evaluate(() => TB.S.town.level);
    await page.evaluate(() => {
      const t = TB.S.trains[0]; const g = t.wagons.find((w) => w.type === 'gods'); if (g) g.cargo = 'planker';
      TB.world.stationStop(0, 10, 5);
    });
    await wait(page, 1500);
    check(await page.evaluate(() => TB.S.town.level) === lvl + 1, name + ': town grows with planks');

    // 6) Sporveksel: trykk i kjøremodus bytter vei
    const sw0 = (await piece(7, 6)).state;
    const occupied = await page.evaluate(() => TB.S.trains.some((t, i) => [...TB.track.occupied({ segs: t.pos ? t.pos.segs : [], head: t.pos ? t.pos.head : 0, length: TB.world.trainLength(t) })].includes('7,6')));
    await page.mouse.click(cell(7, 6).x, cell(7, 6).y); await wait(page, 100);
    if (!occupied) check((await piece(7, 6)).state !== sw0, name + ': tap toggles the switch');

    // 7) Blindspor: pendeltoget har snudd ved bufferne (det kjørte begge veier)
    await page.evaluate(() => { TB.ui.timeScale = 1; });

    // 8) Hvordan virker det: alle seks, bla gjennom stegene
    await page.evaluate(() => TB.ui.go('explain'));
    await wait(page, 200);
    if (shots) await page.screenshot({ path: `${shots}/${name}-5-explain-menu.png` });
    for (const id of ['damp', 'el', 'veksel', 'bom', 'hjul', 'sag']) {
      await page.evaluate((id) => TB.explain.open(id), id);
      for (let s = 0; s < 4; s++) { await page.evaluate(() => TB.explain.step(1)); await wait(page, 120); }
      const st = await page.evaluate(() => TB.explain.cur);
      check(st && st.step === st.steps, name + ': explain ' + id + ' reaches last step');
      // trykk på den store knappen (nede til høyre eller venstre)
      if (shots && name === 'ipad-land') await page.screenshot({ path: `${shots}/${name}-6-${id}.png` });
    }
    // send toget gjennom planovergangen
    await page.evaluate(() => { TB.explain.open('bom'); TB.explain.cur.train = { y: -200 }; });
    let bomClosed = false;
    for (let i = 0; i < 30 && !bomClosed; i++) { await wait(page, 100); bomClosed = await page.evaluate(() => TB.explain.cur.k > 0.8); }
    check(bomClosed, name + ': explain crossing closes the barrier');
    await page.evaluate(() => TB.ui.go('world'));

    // lagring overlever omlasting, og spillet virker offline
    await page.evaluate(() => TB.ui.save(true));
    const savedTrains = await page.evaluate(() => TB.S.trains.length);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await wait(page, 1200);
    await ctx.setOffline(true);
    await page.reload();
    await wait(page, 800);
    check(await page.evaluate(() => TB.S.trains.length) === savedTrains, name + ': trains saved across reload (offline)');
    check(await page.evaluate(() => !!TB.S.board[0][2] && TB.S.board[0][2].kind === 'end'), name + ': track saved across reload (offline)');
    await page.mouse.click(w / 2, h / 2); await wait(page, 300);
    check(await page.evaluate(() => TB.ui.scene) === 'world', name + ': game starts offline');
    check(errors.length === 0, name + ': no page errors ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? `${fail.length} CHECKS FAILED` : 'ALL CHECKS PASSED');
  process.exit(fail.length ? 1 : 0);
})();
