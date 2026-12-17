// Touch (multi-touch), mouse and keyboard input.
// Touch zones are generous so small hands can play:
//   left half of the screen  = steering (left / right of the two buttons)
//   right half of the screen = pedals   (STOP on the inner side, GO on the outer side)
(function (RG) {
  'use strict';

  const I = {
    pointers: new Map(),
    keys: {},
    layout: null,
    onTap: null,          // function(x, y) -> true if the tap was consumed (e.g. pause button)
    usedTouch: false,

    init(el) {
      const opts = { passive: false };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.pointerType === 'touch') this.usedTouch = true;
        const p = { x: e.clientX, y: e.clientY, ignore: false };
        if (this.onTap && this.onTap(p.x, p.y)) p.ignore = true;
        this.pointers.set(e.pointerId, p);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }, opts);
      el.addEventListener('pointermove', (e) => {
        const p = this.pointers.get(e.pointerId);
        if (p) { p.x = e.clientX; p.y = e.clientY; }
      }, opts);
      const up = (e) => { this.pointers.delete(e.pointerId); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      // stop iOS scrolling / zooming / long-press menus while racing
      el.addEventListener('touchstart', (e) => e.preventDefault(), opts);
      el.addEventListener('touchmove', (e) => e.preventDefault(), opts);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      document.addEventListener('gesturestart', (e) => e.preventDefault());

      window.addEventListener('keydown', (e) => {
        this.keys[e.code] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (this.onKey) this.onKey(e.code);
      });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
      window.addEventListener('blur', () => { this.keys = {}; this.pointers.clear(); });
    },

    clear() { this.pointers.clear(); this.keys = {}; },

    // Button positions in CSS pixels, recomputed on resize.
    computeLayout(w, h, safe) {
      const s = RG.clamp(Math.min(w, h) * 0.17, 62, 118);
      const pad = s * 0.22;
      const by = h - safe.bottom - pad - s * 0.55;
      const left = { x: safe.left + pad + s * 0.5, y: by, r: s * 0.5 };
      const right = { x: left.x + s * 1.6, y: by, r: s * 0.5 };   // god avstand mellom svingeknappene
      const gas = { x: w - safe.right - pad - s * 0.62, y: by - s * 0.05, r: s * 0.62 };
      const brake = { x: gas.x - s * 1.32, y: by + s * 0.08, r: s * 0.46 };
      const pr = RG.clamp(s * 0.3, 20, 30);
      const pause = { x: safe.left + 10 + pr, y: safe.top + 10 + pr, r: pr };
      this.layout = {
        size: s, left, right, gas, brake, pause,
        steerSplit: (left.x + right.x) / 2,
        pedalSplit: (gas.x + brake.x) / 2,
        mid: w / 2,
      };
      return this.layout;
    },

    state() {
      const L = this.layout;
      let left = false, right = false, gas = false, brake = false;
      if (L) {
        for (const p of this.pointers.values()) {
          if (p.ignore) continue;
          if (p.x < L.mid) {
            if (p.x < L.steerSplit) left = true; else right = true;
          } else {
            if (p.x > L.pedalSplit) gas = true; else brake = true;
          }
        }
      }
      const k = this.keys;
      if (k.ArrowLeft || k.KeyA) left = true;
      if (k.ArrowRight || k.KeyD) right = true;
      if (k.ArrowUp || k.KeyW) gas = true;
      if (k.ArrowDown || k.KeyS || k.Space) brake = true;
      return { steer: (right ? 1 : 0) - (left ? 1 : 0), left, right, gas, brake };
    },
  };

  RG.input = I;
})(window.RG);
