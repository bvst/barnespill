// Automatisk test av Sang Thong: spiller gjennom alle delene (alle oppgaver og quizen) på tre skjermstørrelser,
// sjekker at ordene samles, at stjernen deles ut, at alt virker offline, og tar skjermbilder.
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
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const m of sw.matchAll(/'\.\/([^']+)'/g)) check(fs.existsSync(path.join(root, m[1])), 'sw.js lists missing file ' + m[1]);
  const list = JSON.parse(fs.readFileSync(path.join(root, 'voice', 'index.json'), 'utf8'));
  for (const k of list) check(fs.existsSync(path.join(root, 'voice', k + '.mp3')), 'voice/index.json lists missing ' + k);

  const srv = await serve(8162);
  const browser = await chromium.launch();
  const sizes = [['ipad-land', 1180, 820], ['phone-port', 390, 844], ['phone-land', 844, 390]].filter((x) => !process.env.ONLY || x[0] === process.env.ONLY);
  for (const [name, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'allow', hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://localhost:8162/index.html');
    await wait(page, 500);
    if (shots) await page.screenshot({ path: `${shots}/${name}-00-title.png` });
    // Alle tekstene spillet sier, må ha et taleklipp (når klippene er tatt i bruk).
    const noClip = await page.evaluate(async () => {
      for (let i = 0; i < 50 && !RK.audio.hasClip(RK.LINES.welcome); i++) await new Promise((r) => setTimeout(r, 100));
      const miss = [];
      const need = (t, l) => { if (!RK.audio.hasClip(t, l)) miss.push(t); };
      for (const l of Object.values(RK.LINES)) need(l);
      for (const w of Object.values(RK.WORDS)) { need(w.th, 'th'); need(RK.LINES.means + ' ' + w.no + '.'); }
      for (const n of RK.NUMBERS) need(n.th, 'th');
      for (const P of RK.PARTS) for (const sc of P.scenes) for (const st of sc.steps) { if (st.n) need(st.n); if (st.say) need(st.say); }
      for (const P of RK.PARTS) for (const q of P.quiz) need(q.q);
      for (const P of RK.PARTS) for (const sc of P.scenes) for (const st of sc.steps) if (st.task === 'tapNames') for (const id of st.targets) need(RK.hello(RK.NAMES[sc.actors[id].kind] ? sc.actors[id].kind : id));
      return miss;
    });
    if (list.length) check(!noClip.length, name + ': lines without voice clip: ' + noClip.slice(0, 5).join(' | '));
    await page.click('#startBtn', { force: true });
    await page.evaluate(() => RK.audio.setMuted(true));
    await wait(page, 300);
    check(await page.evaluate(() => RK.game.screen) === 'menu', name + ': start -> menu');
    if (shots) await page.screenshot({ path: `${shots}/${name}-01-menu.png` });
    // THAI=off: thai-ordkortene skrus av med knappen i menyen. Da skal ingen ordkort vises, og quizen har bare spørsmål om historien.
    const thaiOff = process.env.THAI === 'off';
    if (thaiOff) {
      await page.click('#menu .thaiBtn', { force: true });
      check(await page.evaluate(() => RK.game.save().cards === false && /av$/.test(document.querySelector('#menu .thaiBtn').textContent)), name + ': thai-ord skrudd av');
    }
    const nParts = await page.evaluate(() => RK.PARTS.length);
    for (let pi = 0; pi < nParts; pi++) {
    if (process.env.PART && +process.env.PART !== pi + 1) continue;
    const nq = await page.evaluate(([i, off]) => RK.PARTS[i].quiz.filter((q) => !off || !q.listen).length, [pi, thaiOff]);
    await page.evaluate((i) => document.querySelectorAll('.part .play')[i].click(), pi);
    const seen = new Set();
    let guard = 0;
    while (guard++ < 600) {
      const st = await page.evaluate(() => {
        const G = RK.game; const sc = G.part && G.part.scenes[G.sceneIdx];
        const step = sc && sc.steps[G.stepIdx];
        return { screen: G.screen, scene: sc && sc.id, step: G.stepIdx, task: step && step.task, card: !document.querySelector('#card').hidden, next: !document.querySelector('#next').hidden };
      });
      if (st.screen !== 'play') break;
      if (thaiOff && st.card) { check(false, name + ' del ' + (pi + 1) + ': ordkort vist selv om thai-ord er av'); break; }
      const tag = st.scene + '-' + st.step;
      if (process.env.DEBUG) console.log(tag, st.task || '', st.card ? 'card' : '', st.next ? 'next' : '');
      if (!seen.has(tag)) {
        seen.add(tag);
        if (shots && (st.step === 0 || st.task)) { await wait(page, 900); await page.screenshot({ path: `${shots}/${name}-p${pi + 1}-s-${tag}.png` }); }
      }
      if (st.card) {
        if (shots && !seen.has('card-' + tag)) { seen.add('card-' + tag); await page.screenshot({ path: `${shots}/${name}-p${pi + 1}-card-${tag}.png` }); }
        await page.click('#card .ok', { force: true }); await wait(page, 150); continue;
      }
      if (st.task) {
        await wait(page, 1200);
        // Alt barnet skal trykke på, må synes: ikke bak tekstboksen eller topplinjen, og ikke utenfor skjermen.
        const hidden = await page.evaluate(() => {
          const G = RK.game; const step = G.part.scenes[G.sceneIdx].steps[G.stepIdx];
          const ids = [].concat(step.targets || [], step.bushes || [], step.target || [], step.item || [], step.bird || []).filter((id) => step.task !== 'count' || id);
          const tb = document.querySelector('#textbox').getBoundingClientRect();
          const top = document.querySelector('#topbar').getBoundingClientRect();
          const out = [];
          for (const id of ids) {
            const a = G.actors[id]; if (!a || a.hide) continue;
            const r = a.el.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const underText = cy > tb.top - 4 && cx > tb.left && cx < tb.right;
            const offscreen = cx < 0 || cx > innerWidth || cy < top.bottom || r.bottom > innerHeight + 2;
            const lowHalfHidden = r.bottom > tb.top + r.height * 0.25 && cx > tb.left && cx < tb.right;
            if (underText || offscreen || lowHalfHidden) out.push(id + ' ' + JSON.stringify({ top: Math.round(r.top), bottom: Math.round(r.bottom), cx: Math.round(cx), textTop: Math.round(tb.top) }));
          }
          return out;
        });
        check(!hidden.length, name + ' del ' + (pi + 1) + ': ' + tag + ' hidden: ' + hidden.join('; '));
        await page.evaluate(async (task) => {
          const G = RK.game; const step = G.part.scenes[G.sceneIdx].steps[G.stepIdx];
          const svg = document.querySelector('#stage');
          const tap = (el, id) => { const o = { bubbles: true, pointerId: id || 1, clientX: 10, clientY: 10 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); };
          const actor = (id) => G.actors[id].el.querySelector('.bob').firstElementChild || G.actors[id].el;
          const sl = (ms) => new Promise((r) => setTimeout(r, ms));
          if (task === 'tapNames') for (const t of step.targets) { tap(actor(t)); await sl(50); }
          else if (task === 'walk' || task === 'flap') for (let i = 0; i < step.taps; i++) { tap(svg); await sl(60); }
          else if (task === 'count') for (let i = 0; i < 10; i++) { tap(actor(step.target)); await sl(1300); }
          else if (task === 'countTap') for (const t of step.targets) { tap(actor(t)); await sl(1300); }
          else if (task === 'find') for (const b of step.bushes) { tap(actor(b)); await sl(150); }
          else if (task === 'chase') for (let i = 0; i < step.spots.length; i++) { tap(actor(step.target)); await sl(700); }
          else if (task === 'reveal') tap(actor(step.target));
          else if (task === 'drag') tap(actor(step.item));
        }, st.task);
        if (shots) await page.screenshot({ path: `${shots}/${name}-p${pi + 1}-t-${tag}-after.png` });
        await wait(page, 4500);
        const st2 = await page.evaluate(() => RK.game.sceneIdx + '-' + RK.game.stepIdx);
        check(st2 !== st.scene + '-' + st.step, name + ' del ' + (pi + 1) + ': task ' + st.task + ' in ' + tag + ' did not finish');
        continue;
      }
      if (st.next) { await page.click('#next', { force: true }); }
      await wait(page, 250);
    }
    check(await page.evaluate(() => RK.game.screen) === 'quiz', name + ' del ' + (pi + 1) + ': story -> quiz');
    await wait(page, 1500);
    if (shots) await page.screenshot({ path: `${shots}/${name}-p${pi + 1}-q-quiz.png` });
    // Quiz: trykk først et feil svar, så det riktige.
    for (let i = 0; i < nq; i++) {
      await page.evaluate(() => {
        const n = document.querySelectorAll('.opt').length;
        const q = RK.game.part.quiz.filter((x) => RK.game.save().cards !== false || !x.listen)[+document.querySelector('.qn').textContent.match(/\d+/)[0] - 1];
        document.querySelectorAll('.opt')[(q.a + 1) % n].click();
        setTimeout(() => document.querySelectorAll('.opt')[q.a].click(), 400);
      });
      await wait(page, 2600);
    }
    await wait(page, 1000);
    check(await page.evaluate(() => RK.game.screen) === 'done', name + ' del ' + (pi + 1) + ': quiz -> done');
    if (shots) await page.screenshot({ path: `${shots}/${name}-p${pi + 1}-z-done.png` });
    check(await page.evaluate((i) => RK.game.save().stars[i + 1] === true, pi), name + ' del ' + (pi + 1) + ': star given');
    await page.evaluate(() => RK.game.menu()); await wait(page, 300);
    }
    if (process.env.PART) { await ctx.close(); continue; }
    await page.evaluate(() => { RK.game.startQuiz(RK.PARTS[RK.PARTS.length - 1]); }); await wait(page, 300);
    await page.evaluate(() => { RK.game.home(); }); await wait(page, 200);
    const sv = await page.evaluate(() => RK.game.save());
    check(sv.words.length === Object.keys(await page.evaluate(() => RK.WORDS)).length, name + ': all words learned (' + sv.words.length + ')');
    await page.click('#bookBtn', { force: true }); await wait(page, 400);
    if (shots) await page.screenshot({ path: `${shots}/${name}-z-book.png` });
    check(await page.evaluate(() => document.querySelectorAll('.wcard.unknown').length) === 0, name + ': book complete');

    // Offline
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); await wait(page, 500);
    await ctx.setOffline(true);
    await page.reload(); await wait(page, 600);
    check(await page.evaluate(() => !!document.querySelector('#startBtn') && typeof RK.art === 'object'), name + ': works offline');
    if (list.length) check(await page.evaluate(async (k) => { try { const r = await fetch('voice/' + k + '.mp3'); return r.ok && (await r.arrayBuffer()).byteLength > 1000; } catch (e) { return false; } }, list[list.length - 1]), name + ': voice clips work offline');
    // Safari ber om lyd i biter. Service workeren skal da svare 206 med akkurat de bytene, også uten nett.
    if (list.length) check(await page.evaluate(async (k) => { try { const r = await fetch('voice/' + k + '.mp3', { headers: { Range: 'bytes=0-1' } }); return r.status === 206 && (await r.arrayBuffer()).byteLength === 2 && /^bytes 0-1\/\d+$/.test(r.headers.get('Content-Range')); } catch (e) { return false; } }, list[0]), name + ': voice clips answer range requests offline');
    if (list.length) check(await page.evaluate(async (n) => { const ks = (await caches.keys()).filter((k) => /-voice-\d+$/.test(k)); return ks.length === 1 && (await (await caches.open(ks[0])).keys()).length === n; }, list.length), name + ': every voice clip is in the voice cache');
    await ctx.setOffline(false);
    check(errors.length === 0, name + ': console errors: ' + errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fail.length ? `${fail.length} FAILED` : 'ALL OK');
  process.exitCode = fail.length ? 1 : 0;
})();
