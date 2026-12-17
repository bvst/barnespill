// Røyktest: starter hver reise, kjører gjennom den og sjekker at alt virker.
// Bruk: node togreisen/tools/test.js   (lagrer skjermbilder i screenshots/)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');

(async () => {
  const srv = await serve(8131);
  const browser = await chromium.launch();
  const out = path.join(__dirname, '..', '..', 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8131/index.html');
  await page.waitForTimeout(800);
  // Husk alt spillet sier, så vi kan sjekke at det finnes et taleklipp (eller en plass i lista) for hver setning.
  await page.evaluate(() => { window.__said = []; const say = TG.Speech.say.bind(TG.Speech); TG.Speech.say = t => { window.__said.push(t); say(t); }; });
  await page.screenshot({ path: path.join(out, 'tog-menu.png') });
  const results = [];
  const nJ = await page.evaluate(() => TG.JOURNEYS.length);
  for (let j = 0; j < nJ; j++) {
    await page.evaluate(j => TG.startJourney(j), j);
    await page.evaluate(() => TG.step(8));
    const boarded = await page.evaluate(() => TG.G.train.seats.filter(Boolean).length);
    await page.screenshot({ path: path.join(out, `tog-${j}-start.png`) });
    // kjør til hver stasjon og stopp
    const r = await page.evaluate(async (j) => {
      const G = TG.G, shots = [];
      let spotted = 0;
      for (let guard = 0; guard < 4000 && G.state === 'play'; guard++) {
        const st = G.stations[G.nextSt];
        if (!G.stop) {
          if (st && st.x - G.train.x < 2400) TG.setLever('stop'); else TG.setLever('fast');
        }
        TG.step(0.5);
        // trykk på et dyr som er synlig
        if (guard % 6 === 0) {
          const a = G.animals.find(a => { const [x] = TG.screenOf(a); return x > 100 && x < innerWidth - 100 && !G.trip.has(a.id); });
          if (a) { TG.spot(a); spotted++; }
        }
        if (guard % 40 === 20) TG.horn();
        if (G.endT > 0) { TG.step(3.5); break; }
      }
      return { state: G.state, stops: G.stats.stops, stations: G.stations.length, pax: G.stats.pax, seen: G.trip.size, spotted, x: Math.round(G.train.x), total: G.total };
    }, j);
    r.boarded = boarded;
    results.push(r);
    await page.screenshot({ path: path.join(out, `tog-${j}-end.png`) });
    await page.evaluate(() => document.getElementById('againBtn').click());
  }
  console.log(JSON.stringify(results, null, 1));
  console.log('errors', errors);
  // Tale: alt spillet sa skal stå i tools/phrases.json, og alle klipp i voice.js skal finnes og være med i sw.js.
  const phrases = require('./phrases.json');
  const said = [...new Set(await page.evaluate(() => window.__said))];
  const keyOf = await page.evaluate(t => t.map(x => TG.voiceKey(x)), said);
  const missing = said.filter((t, i) => phrases[keyOf[i]] !== t);
  console.log('said', said.length, 'phrases; not in tools/phrases.json:', missing);
  const root = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const clips = await page.evaluate(() => [...TG.Clips.have]);
  const badClips = clips.filter(k => !fs.existsSync(path.join(root, 'voice', k + '.mp3')) || !sw.includes(`'./voice/${k}.mp3'`));
  if (fs.existsSync(path.join(root, 'voice'))) for (const f of fs.readdirSync(path.join(root, 'voice'))) if (!clips.includes(f.replace(/\.mp3$/, ''))) badClips.push('not in voice.js: ' + f);
  console.log('voice clips', clips.length, 'problems:', badClips);
  let clipPlays = true;
  if (clips.length) {
    clipPlays = await page.evaluate(async () => { TG.Speech.say('Alle om bord!'); await new Promise(r => setTimeout(r, 800)); return !!TG.Clips.src; });
    console.log('clip plays:', clipPlays);
  }
  const ok = !missing.length && !badClips.length && clipPlays && !errors.length && results.every(r => r.state === 'end' && r.stops === r.stations && r.boarded === 3 && r.seen > 0);
  console.log(ok ? 'TESTS PASSED' : 'TESTS FAILED');
  await browser.close(); srv.close();
  process.exit(ok ? 0 : 1);
})();
