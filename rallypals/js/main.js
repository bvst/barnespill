// Boot, main loop, menus and offline support.
(function (RG) {
  'use strict';
  RG.FONT = '"Trebuchet MS", "Arial Rounded MT Bold", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

  const save = RG.save.load();
  RG.audio.setEnabled(save.sound);

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const canvas3d = document.getElementById('game3d');
  let r3d = null;
  try { if (RG.has3D) r3d = new RG.Renderer3D(canvas3d); } catch (e) { r3d = null; }
  RG.getRenderer3D = () => r3d; // used by the automated tests
  const probe = document.getElementById('safe-probe');
  let W = 0, H = 0, DPR = 1, layout = null;
  RG.safe = { top: 0, right: 0, bottom: 0, left: 0 };

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    const cs = getComputedStyle(probe);
    RG.safe = {
      top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0,
      bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0,
    };
    layout = RG.input.computeLayout(W, H, RG.safe);
    if (r3d) r3d.resize(W, H);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();

  RG.input.init(canvas);

  // ---------------------------------------------------------------- state
  const game = {
    race: null,      // the race being played
    demo: null,      // attract-mode race behind the menus
    screen: 'title',
    trackIndex: 0,
  };
  RG.game = game;

  function makeDemo() {
    const ti = Math.floor(Math.random() * RG.TRACKS.length);
    game.demo = new RG.Race({ trackIndex: ti, charId: save.character, vehicleId: save.vehicle, demo: true, settings: {} });
  }

  // ---------------------------------------------------------------- screens
  const screens = {};
  document.querySelectorAll('.screen').forEach((el) => { screens[el.id.replace('screen-', '')] = el; });

  function show(name) {
    game.screen = name;
    for (const k in screens) screens[k].classList.toggle('active', k === name);
    if (RG.SAY.screens[name]) RG.Voice.say(RG.SAY.screens[name]);
    else if (name !== 'results') RG.Voice.stop();
    if (name === 'chars') buildChars();
    if (name === 'vehicles') buildVehicles();
    if (name === 'tracks') buildTracks();
    if (name === 'settings') {
      document.getElementById('set-sound').checked = save.sound;
      document.getElementById('set-autogas').checked = save.autoGas;
      const camSel = document.getElementById('set-camera');
      camSel.value = save.camera || 'behind';
      for (const o of camSel.options) if (o.value !== '2d') o.disabled = !r3d;
    }
  }
  function hideAll() {
    game.screen = null;
    for (const k in screens) screens[k].classList.remove('active');
  }

  function cardCanvas(w, h) {
    const c = document.createElement('canvas');
    const d = 2;
    c.width = w * d; c.height = h * d;
    const g = c.getContext('2d');
    g.scale(d, d);
    return { c, g };
  }

  function buildChars() {
    const grid = document.getElementById('char-grid');
    grid.innerHTML = '';
    for (const ch of RG.CHARACTERS) {
      const card = document.createElement('div');
      card.className = 'card' + (ch.id === save.character ? ' selected' : '');
      const { c, g } = cardCanvas(140, 120);
      g.fillStyle = RG.shade(ch.color, 0.75);
      g.beginPath(); g.arc(70, 64, 54, 0, Math.PI * 2); g.fill();
      g.translate(70, 70);
      RG.drawCharacter(g, ch.id, 34);
      card.appendChild(c);
      card.insertAdjacentHTML('beforeend', '<div class="name">' + ch.name + '</div><div class="sub">' + ch.animal + '</div>');
      card.addEventListener('click', () => {
        RG.audio.unlock(); RG.audio.click();
        save.character = ch.id; RG.save.write();
        RG.Voice.say(RG.SAY.character(ch));
        grid.querySelectorAll('.card').forEach((x) => x.classList.remove('selected'));
        card.classList.add('selected');
      });
      card.addEventListener('dblclick', () => show('vehicles'));
      grid.appendChild(card);
    }
  }

  function pips(n) {
    let s = '<span class="pips">';
    for (let i = 1; i <= 5; i++) s += '<span class="pip' + (i <= n ? ' on' : '') + '"></span>';
    return s + '</span>';
  }

  function buildVehicles() {
    const grid = document.getElementById('veh-grid');
    grid.innerHTML = '';
    const ch = RG.charById(save.character);
    for (const v of RG.VEHICLES) {
      const card = document.createElement('div');
      card.className = 'card' + (v.id === save.vehicle ? ' selected' : '');
      const { c, g } = cardCanvas(200, 120);
      g.fillStyle = '#e8f1fb';
      RG.fillRR(g, 0, 0, 200, 120, 14, '#e8f1fb');
      RG.drawVehicleIcon(g, v.id, ch.color, ch.id, 100, 62, 1.35);
      card.appendChild(c);
      card.insertAdjacentHTML('beforeend',
        '<div class="name">' + v.name + '</div><div class="sub">' + v.desc + '</div>' +
        '<div class="stats">' +
        '<div class="stat"><b>Fart</b>' + pips(v.speed) + '</div>' +
        '<div class="stat"><b>Start</b>' + pips(v.accel) + '</div>' +
        '<div class="stat"><b>Styring</b>' + pips(v.handling) + '</div>' +
        '<div class="stat"><b>Terreng</b>' + pips(v.offroad) + '</div>' +
        '</div>');
      card.addEventListener('click', () => {
        RG.audio.unlock(); RG.audio.click();
        save.vehicle = v.id; RG.save.write();
        RG.Voice.say(RG.SAY.vehicle(v));
        grid.querySelectorAll('.card').forEach((x) => x.classList.remove('selected'));
        card.classList.add('selected');
      });
      grid.appendChild(card);
    }
  }

  function starsHtml(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>';
    return s;
  }

  function trackPreview(g, ti, w, h) {
    const T = RG.getTrack(ti), th = T.theme, b = T.bounds;
    RG.fillRR(g, 0, 0, w, h, 14, th.ground);
    const pad = 16;
    const sc = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
    g.save();
    RG.rrect(g, 0, 0, w, h, 14); g.clip();
    g.translate(w / 2, h / 2);
    g.scale(sc, sc);
    g.translate(-(b.minX + b.maxX) / 2, -(b.minY + b.maxY) / 2);
    g.lineJoin = 'round';
    g.strokeStyle = th.roadEdge; g.lineWidth = T.width + 60; g.stroke(T.path);
    for (const wt of T.sea.concat(T.jumps)) { g.fillStyle = '#3aa0e0'; g.fill(wt.path); }
    for (const sc of T.shortcuts) {
      g.strokeStyle = '#c99d63'; g.lineWidth = sc.width + 30; g.setLineDash([sc.width, sc.width * 0.6]); g.stroke(sc.path);
    }
    g.setLineDash([]);
    g.strokeStyle = th.road; g.lineWidth = T.width; g.stroke(T.path);
    const s0 = T.s[0];
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s0.x, s0.y, T.width * 0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(s0.x, s0.y, T.width * 0.35, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function buildTracks() {
    const grid = document.getElementById('track-grid');
    grid.innerHTML = '';
    RG.TRACKS.forEach((t, i) => {
      const card = document.createElement('div');
      card.className = 'card';
      const { c, g } = cardCanvas(230, 130);
      trackPreview(g, i, 230, 130);
      card.appendChild(c);
      const best = (save.best[t.id] != null ? 'Rekord ' + RG.formatTime(save.best[t.id]) : t.laps + ' runder') +
        (t.shortcuts || t.autoShortcuts ? ' &middot; snarveier' : '') + (t.jumps ? ' &middot; tunnel og hopp' : '') + (t.loops ? ' &middot; loop' : '');
      card.insertAdjacentHTML('beforeend',
        '<div class="name">' + (i + 1) + '. ' + t.name + '</div>' +
        '<span class="badge ' + t.difficulty + '">' + RG.LEVEL_NAMES[t.difficulty] + '</span>' +
        '<div class="stars">' + starsHtml(save.stars[t.id] || 0) + '</div>' +
        '<div class="sub">' + best + '</div>');
      card.addEventListener('click', () => startRace(i));
      grid.appendChild(card);
    });
  }

  function drawTitleArt() {
    const c = document.getElementById('title-art');
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const list = RG.CHARACTERS.slice(0, 4);
    const vs = ['kart', 'racer', 'truck', 'scooter'];
    list.forEach((ch, i) => {
      const x = 90 + i * 155, y = 120 + (i % 2 ? -18 : 18);
      g.save(); g.translate(x, y); g.rotate(-0.25);
      RG.drawVehicleIcon(g, vs[i], ch.color, ch.id, 0, 0, 1.6);
      g.restore();
    });
  }

  // ---------------------------------------------------------------- race flow
  function startRace(ti) {
    RG.audio.unlock();
    RG.audio.click();
    game.trackIndex = ti;
    RG.input.clear();
    game.race = new RG.Race({
      trackIndex: ti,
      charId: save.character,
      vehicleId: save.vehicle,
      settings: save,
      onFinish: finishRace,
    });
    hideAll();
    RG.Voice.say(RG.SAY.trackStart(RG.TRACKS[ti]));
    RG.audio.startEngine();
  }

  function finishRace(res) {
    const ti = res.trackIndex;
    const id = RG.TRACKS[ti].id;
    save.stars[id] = Math.max(save.stars[id] || 0, res.stars);
    const newBest = res.time != null && (save.best[id] == null || res.time < save.best[id]);
    if (newBest) save.best[id] = res.time;
    RG.save.write();
    RG.audio.stopEngine();

    const placeEl = document.getElementById('res-place');
    placeEl.textContent = RG.ordinal(res.place) + ' plass!';
    placeEl.style.color = res.place === 1 ? '#ffd23f' : res.place === 2 ? '#dfe6ee' : res.place === 3 ? '#e3a16b' : '#ffffff';
    document.getElementById('res-stars').innerHTML = starsHtml(res.stars);
    let msg;
    const last = ti + 1 >= RG.TRACKS.length;
    const M = RG.RESULT_MSG;
    if (res.place === 1 && last) msg = M.champion;
    else if (res.place === 1) msg = M.win;
    else if (res.place <= 3) msg = M.podium;
    else msg = M.other;
    if (newBest && res.place <= 3) msg += M.record;
    document.getElementById('res-msg').textContent = msg;

    const list = document.getElementById('res-list');
    list.innerHTML = '';
    res.order.forEach((o, i) => {
      const li = document.createElement('li');
      if (o.isPlayer) li.className = 'me';
      const { c, g } = cardCanvas(34, 34);
      g.translate(17, 19);
      RG.drawCharacter(g, o.charId, 11);
      li.innerHTML = '<span class="pos">' + RG.ordinal(i + 1) + '</span>';
      li.appendChild(c);
      li.insertAdjacentHTML('beforeend', '<span>' + o.name + (o.isPlayer ? ' (deg)' : '') + '</span><span class="t">' + (o.time != null ? RG.formatTime(o.time) : '') + '</span>');
      list.appendChild(li);
    });
    const next = document.getElementById('btn-next');
    next.hidden = ti + 1 >= RG.TRACKS.length;
    show('results');
    RG.Voice.say(RG.SAY.result(res.place, msg));
  }

  function pause() {
    if (!game.race || game.race.paused || game.race.ended) return;
    game.race.paused = true;
    RG.audio.setEngine(0, false);
    show('pause');
  }
  function resume() {
    if (!game.race) return;
    RG.input.clear();
    game.race.paused = false;
    hideAll();
  }
  function quitRace() {
    game.race = null;
    RG.audio.stopEngine();
    show('tracks');
  }

  RG.input.onTap = (x, y) => {
    if (!game.race || !layout) return false;
    const p = layout.pause;
    if ((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) < (p.r + 14) * (p.r + 14)) { pause(); return true; }
    return false;
  };
  RG.input.onKey = (code) => {
    if (code === 'KeyP' || code === 'Escape') {
      if (game.race && game.race.paused && game.screen === 'pause') resume();
      else pause();
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---------------------------------------------------------------- buttons
  document.getElementById('ui').addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    RG.audio.unlock();
    RG.audio.click();
    const a = b.dataset.action;
    switch (a) {
      case 'play': tryFullscreen(); show('chars'); break;
      case 'settings': show('settings'); break;
      case 'back': show(b.dataset.to); break;
      case 'to-vehicles': show('vehicles'); break;
      case 'to-tracks': show('tracks'); break;
      case 'resume': resume(); break;
      case 'restart': startRace(game.trackIndex); break;
      case 'quit': quitRace(); break;
      case 'next-track': startRace(game.trackIndex + 1); break;
      case 'reset':
        if (window.confirm('Vil du slette alle stjerner og rekorder?')) { RG.save.reset(); show('title'); }
        break;
    }
  });
  document.getElementById('set-sound').addEventListener('change', (e) => {
    save.sound = e.target.checked; RG.save.write(); RG.audio.setEnabled(save.sound); RG.audio.unlock(); RG.audio.click();
  });
  document.getElementById('set-camera').addEventListener('change', (e) => {
    save.camera = e.target.value; RG.save.write();
  });
  document.getElementById('set-autogas').addEventListener('change', (e) => {
    save.autoGas = e.target.checked; RG.save.write();
  });

  function tryFullscreen() {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
    const el = document.documentElement;
    if (!isStandalone && el.requestFullscreen && /Android/i.test(navigator.userAgent)) {
      el.requestFullscreen().catch(() => {});
    }
  }

  // ---------------------------------------------------------------- install / offline
  let deferredPrompt = null;
  const installBtn = document.getElementById('install-btn');
  const tip = document.getElementById('install-tip');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (err) { /* ignore */ }
    deferredPrompt = null;
    installBtn.hidden = true;
  });
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!standalone && isIOS) tip.textContent = 'Tips: trykk Del, og så «Legg til på Hjem-skjerm», så kan du spille uten nett.';

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(() => {
        if (!standalone && !isIOS && !tip.textContent) tip.textContent = 'Klar til å spille uten nett.';
      }).catch(() => {});
    });
  }

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!game.race && !game.demo) makeDemo();
    const race = game.race || game.demo;
    race.update(dt, game.race ? RG.input.state() : { steer: 0, gas: false, brake: false });
    const use3D = r3d && save.camera !== '2d';
    canvas3d.style.display = use3D ? 'block' : 'none';
    if (use3D) {
      try {
        r3d.render(race, dt, save.camera, W, H);
        ctx.clearRect(0, 0, W, H);
        if (game.race) race.drawHud(ctx, W, H, layout);
      } catch (e) {
        // if 3D fails for any reason, fall back to the flat view
        console.error(e);
        r3d = null;
      }
    } else {
      race.render(ctx, W, H, layout);
    }
    requestAnimationFrame(frame);
  }

  drawTitleArt();
  show('title');
  requestAnimationFrame(frame);
})(window.RG);
