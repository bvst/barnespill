// Barnelås: felles for forsiden og alle spillene, så små barn ikke faller ut av spillet.
// Originalen ligger i tools/barnelas.js. Kopiene i hver spillmappe lages med
// `node tools/sync-barnelas.js`: endre bare originalen.
//
// 1. «Alle spill»-lenkene (href="../") må holdes inne et lite øyeblikk. Et vanlig trykk gjør ingenting.
// 2. Knapper virker selv om fingeren sklir litt (ellers tror nettleseren at barnet ville rulle).
// 3. Skjermen låses liggende der nettleseren lar oss (Android). <html data-orient="any"> slår det av.
// 4. Tilbake-knappen/-sveipet på Android tar deg ikke ut av spillet.
(function () {
  'use strict';
  if (window.__barnelas) return;
  window.__barnelas = true;
  const HOLD_MS = 800;
  const EXIT = 'a[href="../"], a[href="../index.html"]';
  const TAP = 'button, a[href], [role="button"], label, summary, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"]';

  const css = document.createElement('style');
  css.textContent =
    'html,body{overscroll-behavior:none}' +
    'a,button,[role="button"]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}' +
    '#bl-ring{position:fixed;z-index:2147483647;pointer-events:none;border-radius:50%;' +
    'background:conic-gradient(#3FBF5F calc(var(--k)*1turn),rgba(255,255,255,.75) 0);' +
    '-webkit-mask:radial-gradient(circle,transparent 55%,#000 57%);mask:radial-gradient(circle,transparent 55%,#000 57%)}' +
    '#bl-tip{position:fixed;z-index:2147483647;pointer-events:none;padding:8px 14px;border-radius:16px;' +
    'background:rgba(43,33,64,.9);color:#fff;font:700 16px ui-rounded,system-ui,sans-serif;white-space:nowrap;' +
    'transition:opacity .3s;opacity:0}';
  (document.head || document.documentElement).appendChild(css);

  // ---------- 1. Hold inne for å gå ut ----------
  let hold = null;
  function ringAt(r) {
    let el = document.getElementById('bl-ring');
    if (!el) { el = document.createElement('div'); el.id = 'bl-ring'; document.body.appendChild(el); }
    const d = Math.max(r.width, r.height) + 34;
    el.style.width = el.style.height = d + 'px';
    el.style.left = (r.left + r.width / 2 - d / 2) + 'px';
    el.style.top = (r.top + r.height / 2 - d / 2) + 'px';
    el.style.display = 'block';
    return el;
  }
  let tipTimer = 0;
  function tip(r) {
    let el = document.getElementById('bl-tip');
    if (!el) { el = document.createElement('div'); el.id = 'bl-tip'; el.textContent = 'Hold inne for å gå ut'; document.body.appendChild(el); }
    el.style.display = 'block';
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    const y = r.bottom + 12 + h < innerHeight ? r.bottom + 12 : r.top - h - 12;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.opacity = '1';
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { el.style.opacity = '0'; }, 1800);
  }
  function endHold(showTip) {
    if (!hold) return;
    cancelAnimationFrame(hold.raf);
    const ring = document.getElementById('bl-ring');
    if (ring) ring.style.display = 'none';
    if (showTip && !hold.done) tip(hold.a.getBoundingClientRect());
    hold = null;
  }
  document.addEventListener('pointerdown', (e) => {
    const a = e.target.closest && e.target.closest(EXIT);
    if (!a || e.button > 0) return;
    e.preventDefault();
    endHold(false);
    const t = document.getElementById('bl-tip'); if (t) t.style.opacity = '0';
    const ring = ringAt(a.getBoundingClientRect());
    const h = hold = { a, id: e.pointerId, t0: performance.now(), done: false, raf: 0 };
    const step = (now) => {
      if (hold !== h) return;
      const k = Math.min(1, (now - h.t0) / HOLD_MS);
      ring.style.setProperty('--k', k.toFixed(3));
      if (k >= 1) { h.done = true; endHold(false); location.href = a.href; return; }
      h.raf = requestAnimationFrame(step);
    };
    ring.style.setProperty('--k', '0');
    h.raf = requestAnimationFrame(step);
  }, true);
  const stop = (e) => { if (hold && e.pointerId === hold.id) endHold(e.type === 'pointerup'); };
  document.addEventListener('pointerup', stop, true);
  document.addEventListener('pointercancel', stop, true);
  // Selve klikket på lenken gjør ingenting (bortsett fra med tastatur, der det ikke finnes noe «hold»).
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest(EXIT);
    if (a && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest(EXIT + ',' + TAP)) e.preventDefault(); }, true);

  // ---------- 2. Knapper som tåler at fingeren sklir ----------
  // Når fingeren flytter seg litt under et trykk, tror nettleseren ofte at barnet ville rulle,
  // og da blir det ikke noe klikk. Hvis fingeren slipper på samme knapp uten å ha flyttet seg
  // langt, og nettleseren ikke klikket selv, klikker vi for den.
  let touch = null, nativeClick = null;
  document.addEventListener('touchstart', (e) => {
    touch = null;
    if (e.touches.length !== 1) return;
    const el = e.target.closest && e.target.closest(TAP);
    if (!el || el.matches(EXIT) || el.disabled) return;
    const t = e.touches[0];
    touch = { el, x: t.clientX, y: t.clientY, time: Date.now() };
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', (e) => { if (touch && e.touches.length > 1) touch = null; }, { capture: true, passive: true });
  document.addEventListener('click', (e) => { nativeClick = { target: e.target, time: Date.now() }; }, true);
  window.addEventListener('touchend', (e) => {
    const s = touch; touch = null;
    if (!s || e.defaultPrevented || e.touches.length) return;
    const t = e.changedTouches[0];
    if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 30 || Date.now() - s.time > 1500) return;
    const r = s.el.getBoundingClientRect(), pad = 14;
    if (t.clientX < r.left - pad || t.clientX > r.right + pad || t.clientY < r.top - pad || t.clientY > r.bottom + pad) return;
    const since = Date.now();
    setTimeout(() => {
      const n = nativeClick;
      if (n && n.time >= since - 50 && (s.el.contains(n.target) || n.target.contains(s.el))) return; // nettleseren klikket selv
      if (!s.el.isConnected || s.el.disabled) return;
      const cs = getComputedStyle(s.el);
      if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || !s.el.getClientRects().length) return;
      s.el.click();
    }, 350);
  }, { passive: true });

  // ---------- 3. Liggende skjerm (Android) og 4. tilbake-knappen ----------
  const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
  // Chrome hopper over historikk-steg som er lagt til uten at brukeren har trykket på noe. Steget vi
  // legger til rett etter et «tilbake» teller derfor ikke: neste «tilbake» ville gått ut av spillet.
  // Derfor legges det et nytt steg ved neste trykk (da teller det).
  let renew = false;
  function trapBack() {
    if (renew || !history.state || !history.state.barnelas) history.pushState({ barnelas: true }, '');
    renew = false;
  }
  window.addEventListener('popstate', () => {
    // Tilbake ble trykket (eller sveipet fra skjermkanten): bli her. Forsiden nås med «Alle spill» (hold inne).
    if (!history.state || !history.state.barnelas) history.pushState({ barnelas: true }, '');
    renew = true;
  });
  function onGesture() {
    trapBack();
    if (document.documentElement.dataset.orient === 'any') return;
    const el = document.documentElement;
    const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* ikke støttet (iPhone/iPad) */ } };
    if (!standalone && !document.fullscreenElement && el.requestFullscreen && /Android/i.test(navigator.userAgent)) {
      el.requestFullscreen({ navigationUI: 'hide' }).then(lock, () => {});
    } else lock();
  }
  document.addEventListener('pointerup', onGesture, true);
})();
