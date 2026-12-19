// Automatisk test av de fire dinosaurspillene: spiller gjennom hvert spill på tre skjermstørrelser,
// sjekker at ingenting feiler, at filene i sw.js finnes, og at spillene virker uten nett.
// Bruk: node tools/dino/test.js [mappe-for-skjermbilder]     (ONLY=dinoegget for bare ett spill)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const { GAMES, ROOT } = require('./build');
const shots = process.argv[2];
const fail = [];
const check = (ok, msg) => { if (!ok) { fail.push(msg); console.log('FAIL', msg); } };
const SIZES = [['ipad-land', 1180, 820], ['phone-port', 390, 844], ['phone-land', 844, 390]];
const G = () => DINO.game;   // (bare for lesbarhet i evaluate-kallene)

const PLAY = {
  async dinograveren(p, w, h, tag, shot) {
    const e = await p.evaluate(() => DINO.game.eatBtn());
    await p.mouse.click(e.x, e.y); check(await p.evaluate(() => DINO.game.S.eat === true && DINO.game.scene === 'title'), tag + ': spisevalget kan slås på');
    await p.mouse.click(e.x, e.y); check(await p.evaluate(() => DINO.game.S.eat === false), tag + ': spisevalget kan slås av');
    await p.mouse.click(w / 2, h * 0.86); await p.waitForTimeout(400);
    check(await p.evaluate(() => DINO.game.scene) === 'dig', tag + ': forside -> graving');
    let s1 = false;
    for (let y = 90; y < h + 30; y += 36) {
      await p.mouse.move(8, y); await p.mouse.down(); await p.mouse.move(w - 8, y, { steps: 20 }); await p.mouse.up();
      if (!s1 && y > h * 0.5) { s1 = true; await shot('graver'); }
      if (await p.evaluate(() => DINO.game.scene !== 'dig' || DINO.game.dig.doneT >= 0)) break;
    }
    check(await p.evaluate(() => DINO.game.dig.pieces.every((q) => q.found)), tag + ': fant alle fire beina');
    await p.waitForFunction(() => DINO.game.scene === 'build', null, { timeout: 5000 }); await p.waitForTimeout(600);
    for (let i = 0; i < 4; i++) {
      const q = await p.evaluate((i) => { const g = DINO.game, L = g.buildLayout(g.build.id), pc = g.build.pieces[i]; return { x: pc.x, y: pc.y, tx: L.ox + pc.pc.x * L.s, ty: L.oy + pc.pc.y * L.s }; }, i);
      if (i === 3) await p.mouse.click(q.x, q.y);     // et kort trykk skal også virke
      else { await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(q.tx, q.ty, { steps: 6 }); await p.mouse.up(); }
      await p.waitForTimeout(350); if (i === 1) await shot('bygger');
    }
    await p.waitForFunction(() => DINO.game.scene === 'alive', null, { timeout: 4000 }); await p.waitForTimeout(3700); await shot('levende');
    check(await p.evaluate(() => DINO.game.S.found.length) === 1, tag + ': dinosauren ble lagt i samlingen');
    await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(700);
    check(await p.evaluate(() => DINO.game.scene === 'park' && !!DINO.game.park.newcomer), tag + ': kom til parken, og det nye dyret venter på en innhegning');
    // drar et dyr til midten av en innhegning
    const dragTo = async (id, zone) => {
      const q = await p.evaluate(([id, zone]) => { const g = DINO.game, L = g.parkLayout(), d = g.park.dinos.find((d) => d.id === id), a = g.dinoPos(d, L), b = DINO.art.bounds(DINO.SPECIES[id]), t = g.zoneCenter(zone, L);
        return { x: a.x + b.cx * a.s * d.dir * 0.3, y: a.y - b.h * a.s * 0.45, tx: t.x + b.cx * a.s * d.dir * 0.3, ty: t.y - b.h * a.s * 0.45 }; }, [id, zone]);
      await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(q.tx, q.ty, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
    };
    const hp = await p.evaluate(() => DINO.core.homePos());
    await p.mouse.click(hp.x, hp.y); await p.waitForTimeout(200);
    check(await p.evaluate(() => DINO.game.scene === 'title' && document.body.classList.contains('title')), tag + ': hjem-knappen går til forsiden av spillet');
    await p.mouse.click(w / 2, h * 0.86); await p.waitForTimeout(500);
    check(await p.evaluate(() => DINO.game.scene === 'park' && !!DINO.game.park.newcomer), tag + ': tilbake i parken etter forsiden');
    await shot('nytt-dyr'); await dragTo('trex', 1);
    check(await p.evaluate(() => DINO.game.S.zone.trex === 1 && !DINO.game.park.newcomer), tag + ': dyret kan dras inn i en innhegning');
    // Alle dyrene er funnet: hvert rovdyr i sin egen innhegning og planteeterne sammen, bortsett fra sebraen som står hos T. rex.
    const setup = () => p.evaluate(() => { const g = DINO.game; g.S.found.length = 0; g.S.found.push(...g.ALL); let k = 0; g.ALL.forEach((id) => { g.S.zone[id] = g.meat(id) ? k++ : 12; }); g.S.zone.sebra = 0; g.startPark(); });
    const apart = (zone, id) => p.evaluate(([zone, id]) => { for (const d of DINO.game.park.dinos) if (d.zone === zone) { const z = d.id === id; d.fx = z ? 0.9 : 0.1; d.fy = z ? 1 : 0; d.snapT = 1; } }, [zone, id]);
    const conf = () => p.evaluate(() => DINO.game.park.conf.map((q, i) => (q ? i : '')).join(''));
    await setup(); await p.waitForTimeout(1500); await shot('jager');
    check(await p.evaluate(() => DINO.game.S.pens) === 15, tag + ': parken har fått femten innhegninger');
    check(await conf() === '0', tag + ': rovdyret jager planteeteren i samme innhegning');
    await apart(0, 'sebra'); await dragTo('sebra', 12); await p.waitForTimeout(600); await shot('park');
    check(await p.evaluate(() => DINO.game.S.zone.sebra === 12) && await conf() === '', tag + ': fred når planteeteren er flyttet over gjerdet');
    check(await p.evaluate(() => DINO.game.S.found.length === DINO.game.ALL.length), tag + ': ingen blir spist når valget er av');
    // to rovdyr i samme innhegning slåss, til det ene får sin egen
    await p.evaluate(() => { const g = DINO.game, d = g.park.dinos.find((d) => d.id === 'tiger'); d.zone = g.S.zone.love; }); await p.waitForTimeout(1500); await shot('slass');
    const lz = await p.evaluate(() => DINO.game.S.zone.love);
    check(await conf() === String(lz), tag + ': løve og tiger slåss i samme innhegning');
    // et trykk på løven gjør den til vinner, og tigeren hopper over gjerdet til en ledig innhegning
    const tap = async (id) => { const q = await p.evaluate((id) => { const g = DINO.game, L = g.parkLayout(), d = g.park.dinos.find((d) => d.id === id), a = g.dinoPos(d, L), b = DINO.art.bounds(DINO.SPECIES[id]);
      return { x: a.x + b.cx * a.s * d.dir * 0.3, y: a.y - b.h * a.s * 0.45 }; }, id); await p.mouse.click(q.x, q.y); };
    await apart(lz, 'tiger'); await tap('love'); await p.waitForTimeout(300); await shot('vinner'); await p.waitForTimeout(1200);
    const tz = await p.evaluate(() => DINO.game.S.zone.tiger);
    check(tz !== lz && await conf() === '', tag + ': løven vinner når man trykker på den, og tigeren hopper til en ledig innhegning');
    check(await p.evaluate(() => DINO.game.S.found.includes('tiger')), tag + ': taperen blir ikke spist når valget er av');
    // med spisevalget på spiser vinneren taperen
    await p.evaluate(() => { const g = DINO.game; g.S.eat = true; g.park.dinos.find((d) => d.id === 'gepard').zone = g.S.zone.love; }); await p.waitForTimeout(300);
    await apart(lz, 'gepard'); await tap('love'); await p.waitForTimeout(500);
    check(await p.evaluate(() => !DINO.game.S.found.includes('gepard') && DINO.game.S.found.includes('love')) && await conf() === '', tag + ': vinneren spiser taperen når valget er på');
    await p.evaluate(() => { DINO.game.S.eat = false; });
    // med spisevalget på blir kaninen spist hos T. rex, og må graves fram på nytt
    await p.evaluate(() => { const g = DINO.game; g.S.eat = true; g.park.dinos.find((d) => d.id === 'kanin').zone = 0; });
    await p.waitForFunction(() => !DINO.game.S.found.includes('kanin'), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(400); await shot('spist');
    check(await p.evaluate(() => !DINO.game.S.found.includes('kanin') && !DINO.game.park.dinos.some((d) => d.id === 'kanin') && DINO.game.S.found.includes('trex')), tag + ': rovdyret spiser dyret når valget er på');
    await p.evaluate(() => { DINO.game.S.eat = false; });
    const L = await p.evaluate(() => DINO.game.parkLayout());
    await p.mouse.click(L.bx, L.by); await p.waitForTimeout(400);
    check(await p.evaluate(() => DINO.game.scene) === 'dig', tag + ': hakken starter ny graving');
  },
  async dinoegget(p, w, h, tag, shot) {
    await p.mouse.click(w / 2, h * 0.88); await p.waitForTimeout(600); await shot('reir');
    const hp = await p.evaluate(() => DINO.core.homePos());
    await p.mouse.click(hp.x, hp.y); await p.waitForTimeout(200);
    check(await p.evaluate(() => DINO.game.scene) === 'title', tag + ': hjem-knappen går til forsiden av spillet');
    await p.mouse.click(w / 2, h * 0.88); await p.waitForTimeout(600);
    const e = await p.evaluate(() => DINO.game.eggSpot(2, DINO.game.L()));
    await p.mouse.click(e.x, e.y - e.s * 0.8); await p.waitForTimeout(1500);
    check(await p.evaluate(() => DINO.game.scene) === 'care', tag + ': valgte et egg');
    const be = await p.evaluate(() => DINO.game.bigEgg(DINO.game.L()));
    for (let i = 0; i < 5; i++) { await p.mouse.click(be.x, be.y - be.s * 0.8); await p.waitForTimeout(180); if (i === 2) await shot('egg'); }
    check(await p.evaluate(() => DINO.game.care.phase) === 'feed', tag + ': egget klekket');
    await p.waitForTimeout(700);
    const info = await p.evaluate(() => { const g = DINO.game, l = g.L(); return { diet: DINO.SPECIES[g.care.id].diet, foods: g.FOODS.map((f, i) => ({ id: f.id, ...g.foodPos(i, l) })) }; });
    const wrong = info.foods.find((f) => f.id !== info.diet), right = info.foods.find((f) => f.id === info.diet);
    await p.mouse.click(wrong.x, wrong.y); await p.waitForTimeout(800);
    check(await p.evaluate(() => DINO.game.care.fed) === 0, tag + ': feil mat blir avvist');
    for (let i = 0; i < 6; i++) {
      const d = await p.evaluate(() => DINO.game.dinoPose(DINO.game.L()));
      if (i % 2) await p.mouse.click(right.x, right.y); else { await p.mouse.move(right.x, right.y); await p.mouse.down(); await p.mouse.move(d.mx, d.my, { steps: 5 }); await p.mouse.up(); }
      await p.waitForTimeout(900); if (i === 1) await shot('mater');
    }
    check(await p.evaluate(() => DINO.game.care.phase) === 'big', tag + ': dinosauren ble stor');
    await p.waitForTimeout(3300); await shot('stor');
    await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(3200);
    check(await p.evaluate(() => DINO.game.scene === 'nest' && DINO.game.S.grown.length === 1), tag + ': nytt reir etterpå');
  },
  async dinotrampen(p, w, h, tag, shot) {
    await p.mouse.click(w / 2, h * 0.88); await p.waitForTimeout(400); await shot('velg');
    const hp = await p.evaluate(() => DINO.core.homePos());
    await p.mouse.click(hp.x, hp.y); await p.waitForTimeout(200);
    check(await p.evaluate(() => DINO.game.scene) === 'title', tag + ': hjem-knappen går til forsiden av spillet');
    await p.mouse.click(w / 2, h * 0.88); await p.waitForTimeout(400);
    const id = { 'ipad-land': 'trex', 'phone-port': 'brachiosaurus', 'phone-land': 'spinosaurus' }[tag.split(' ')[1]] || 'trex';
    const k = await p.evaluate((id) => DINO.game.cards().find((k) => k.id === id), id);
    await p.mouse.click(k.x + k.w / 2, k.y + k.h / 2); await p.waitForTimeout(400);
    check(await p.evaluate((id) => DINO.game.scene === 'play' && DINO.game.P.id === id, id), tag + ': valgte ' + id);
    await p.mouse.move(w * 0.92, h * 0.4); await p.mouse.down(); await p.waitForTimeout(3500); await shot('gaar'); await p.waitForTimeout(8500); await p.mouse.up();
    const s = await p.evaluate(() => ({ x: DINO.game.P.x, mud: DINO.game.P.mud, f: DINO.game.followers.length }));
    check(s.x > 2000, tag + ': dinosauren går mot fingeren'); check(s.f >= 1, tag + ': en unge ble med'); check(s.mud === 1, tag + ': ble gjørmete i sølepytten');
    const B = await p.evaluate(() => DINO.game.btns());
    await p.mouse.click(B.roar.x, B.roar.y); await p.waitForTimeout(350); await shot('broler');
    check(await p.evaluate(() => DINO.game.P.roarT < 1), tag + ': brøleknappen virker');
    await p.mouse.click(B.jump.x, B.jump.y); await p.waitForTimeout(250);
    check(await p.evaluate(() => DINO.game.P.y < 0), tag + ': hoppeknappen virker');
    await p.mouse.move(w * 0.04, h * 0.4); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up();
    check(await p.evaluate(() => DINO.game.P.dir) === -1, tag + ': kan snu');
  },
  async dinoredderen(p, w, h, tag, shot) {
    await p.mouse.click(w / 2, h * 0.88);
    const scr = (X, Y) => p.evaluate(([X, Y]) => { const v = DINO.game.view(); return { x: (X - DINO.game.cam) * v.z, y: v.gy + Y * v.z }; }, [X, Y]);
    // Det store nettbrettet spiller alle de faste brettene pluss to tilfeldige; de andre de fire første.
    const levels = tag.includes('ipad') ? 10 : 4;
    for (let lv = 0; lv < levels; lv++) {
      await p.evaluate((lv) => { if (DINO.game.S.level !== lv) { DINO.game.S.level = lv; DINO.game.startLevel(); } }, lv);
      let done = false, acted = 0;
      for (let step = 0; step < 90 && !done; step++) {
        await p.waitForTimeout(400);
        const s = await p.evaluate(() => { const L = DINO.game.L, w = L.waitFor; return { state: L.state, t: L.t, wait: L.babies[0].wait, type: w && w.type, ox: w && w.o.x, pieces: L.pieces.map((q) => ({ x: q.x, y: q.y, slot: !!q.slot, onPath: !!q.onPath, r: q.r, kind: q.kind })) }; });
        if (s.state === 'home') { done = true; break; }
        if (!s.type || s.wait < 1.6) continue;
        if (!acted++ && lv < 6) await shot('brett' + (lv + 1));
        if (s.type === 'sleeper') { const q = await scr(s.ox, -60); for (let i = 0; i < 3; i++) { await p.mouse.click(q.x, q.y); await p.waitForTimeout(140); } }
        else if (s.type === 'boulder') {
          const pc = s.pieces.find((q) => q.onPath && Math.abs(q.x - s.ox) < 5), a = await scr(pc.x, pc.y - 25), t = await scr(pc.x - 40, 150);
          await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(t.x, t.y, { steps: 5 }); await p.mouse.up();
        } else {
          const pc = s.pieces.filter((q) => !q.slot && !q.onPath).sort((a, b) => Math.abs(a.x - s.ox) - Math.abs(b.x - s.ox))[0];
          if (!pc) { check(false, `${tag}: brett ${lv + 1} mangler noe å fylle hullet med`); break; }
          const a = await scr(pc.x, pc.y - (pc.kind === 'rock' ? 25 : 18)), t = await scr(s.ox, 0);
          check(a.x > 0 && a.x < w && a.y > 0 && a.y < h, `${tag}: brett ${lv + 1}: det som trengs er synlig på skjermen`);
          await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(t.x, t.y, { steps: 5 }); await p.mouse.up();
        }
        await p.waitForTimeout(300);
      }
      check(done, `${tag}: brett ${lv + 1} kan fullføres`);
      if (lv === 0) { await p.waitForTimeout(2800); await shot('hjemme'); await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(300); check(await p.evaluate(() => DINO.game.S.level) === 1, tag + ': neste brett etterpå'); }
    }
  },
};

(async () => {
  const PORT = Number(process.env.PORT) || 8151;
  const srv = await serve(PORT, ROOT);
  const browser = await chromium.launch();
  for (const g of GAMES) {
    if (process.env.ONLY && process.env.ONLY !== g.id) continue;
    const dir = path.join(ROOT, g.id), sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
    const listed = [...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
    for (const f of listed) check(fs.existsSync(path.join(dir, f)), `${g.id}: sw.js nevner en fil som mangler: ${f}`);
    const keys = [...fs.readFileSync(path.join(dir, 'js', 'phrases.js'), 'utf8').matchAll(/^\s*"?(\w+)"?: ['"]/gm)].map((m) => m[1]);
    check(keys.length > 5, `${g.id}: fant ikke taletekstene`);
    // Nye taleklipp skal lyttes gjennom av eieren før de tas i bruk. Tekster uten klipp leses av enhetens norske stemme,
    // så det er ikke en feil, men det skal synes.
    const noClip = keys.filter((k) => !listed.includes(`voice/${k}.mp3`));
    if (noClip.length) console.log(`OBS ${g.id}: ${noClip.length} tekster mangler taleklipp og leses av enhetens stemme: ${noClip.join(', ')}`);
    for (const f of ['core.js', 'dino.js']) check(fs.readFileSync(path.join(dir, 'js', f), 'utf8') === fs.readFileSync(path.join(__dirname, f), 'utf8'), `${g.id}: js/${f} er utdatert – kjør node tools/dino/build.js`);
    for (const [name, w, h] of SIZES) {
      const tag = g.id + ' ' + name;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(`http://localhost:${PORT}/${g.id}/index.html`); await page.waitForTimeout(500);
      let n = 0; const shot = async (what) => { if (shots) await page.screenshot({ path: `${shots}/${g.id}-${name}-${n++}-${what}.png` }); };
      await shot('forside');
      check(await page.evaluate(() => DINO.game.scene === 'title' && document.body.classList.contains('title')), tag + ': starter på forsiden');
      try { await PLAY[g.id](page, w, h, tag, shot); } catch (e) { check(false, tag + ': ' + e.message.split('\n')[0]); }
      // uten nett: last siden på nytt og se at spillet starter
      await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(600);
      await ctx.setOffline(true);
      await page.reload(); await page.waitForTimeout(600);
      check(await page.evaluate(() => typeof DINO !== 'undefined' && !!DINO.game && DINO.game.scene === 'title').catch(() => false), tag + ': virker uten nett');
      check(errors.length === 0, tag + ': feil i konsollen: ' + errors.join(' | '));
      await ctx.close();
      console.log('ferdig', tag);
    }
  }
  await browser.close(); srv.close();
  console.log(fail.length ? `\n${fail.length} FEIL` : '\nALLE TESTER BESTO');
  process.exit(fail.length ? 1 : 0);
})();
