// Shared helpers. Everything hangs off the global RG namespace so the game
// works with plain <script> tags (no build step, no modules, works offline).
window.RG = window.RG || {};
(function (RG) {
  'use strict';

  RG.TAU = Math.PI * 2;
  RG.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  RG.lerp = (a, b, t) => a + (b - a) * t;
  RG.wrapAngle = (a) => {
    while (a > Math.PI) a -= RG.TAU;
    while (a < -Math.PI) a += RG.TAU;
    return a;
  };

  // Small deterministic random generator (xorshift32).
  RG.rng = function (seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };

  RG.shuffle = function (arr, rnd) {
    rnd = rnd || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  // Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour.
  RG.shade = function (hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map((x) => x + x).join('');
    let r = parseInt(c.substr(0, 2), 16);
    let g = parseInt(c.substr(2, 2), 16);
    let b = parseInt(c.substr(4, 2), 16);
    if (amt < 0) {
      r *= 1 + amt; g *= 1 + amt; b *= 1 + amt;
    } else {
      r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt;
    }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  };

  RG.ordinal = function (n) {
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return n + 'th';
  };

  RG.formatTime = function (t) {
    if (t == null || !isFinite(t)) return '--:--.-';
    t = Math.round(t * 10) / 10;
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  };

  // ---------- Save data (localStorage, wrapped so it never throws) ----------
  const KEY = 'barnespill-rallypals-v1';
  const DEFAULTS = {
    stars: {},            // track id -> best stars (0..3)
    best: {},             // track id -> best time (seconds)
    character: 'fox',
    vehicle: 'kart',
    sound: true,
    autoGas: false,
    camera: 'behind',     // 'behind' | 'above' | '2d'
  };

  RG.save = {
    data: null,
    load() {
      let d = {};
      try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) d = JSON.parse(raw) || {};
      } catch (e) { d = {}; }
      this.data = Object.assign({}, DEFAULTS, d);
      // older saves used track numbers instead of track ids
      const OLD = ['meadow', 'river', 'forest', 'desert', 'snow', 'volcano'];
      const fix = (o) => {
        const r = {};
        for (const k in o || {}) r[/^\d+$/.test(k) ? OLD[+k] : k] = o[k];
        return r;
      };
      this.data.stars = fix(d.stars);
      this.data.best = fix(d.best);
      delete this.data.unlocked;
      return this.data;
    },
    write() {
      try { window.localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
    },
    reset() {
      this.data = Object.assign({}, DEFAULTS, { stars: {}, best: {},
        character: this.data.character, vehicle: this.data.vehicle,
        sound: this.data.sound, autoGas: this.data.autoGas });
      this.write();
    },
  };
})(window.RG);
