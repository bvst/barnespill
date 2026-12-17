'use strict';
/* Tegnestua – «Mine tegninger»: lagrer ferdige tegninger på enheten og viser dem. */
(function () {
const KEY = 'tegnestua-galleri-v1', MAX = 30;

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
function store(list) {
  // Er lageret fullt, fjernes de eldste tegningene til det er plass.
  for (;;) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { if (list.length <= 1) return false; list.shift(); }
  }
}
function add(canvas) {
  const list = load();
  list.push({ id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), data: canvas.toDataURL('image/jpeg', 0.85) });
  while (list.length > MAX) list.shift();
  return store(list);
}
function remove(id) { store(load().filter((d) => d.id !== id)); }

function dataToBlob(data) {
  const bin = atob(data.split(',')[1]), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: 'image/jpeg' });
}
// Del eller last ned (for de voksne): på iPad/iPhone kan bildet lagres i Bilder.
function share(item) {
  const file = new File([dataToBlob(item.data)], 'tegning.jpg', { type: 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
  const a = document.createElement('a');
  a.href = item.data; a.download = 'tegning.jpg'; document.body.appendChild(a); a.click(); a.remove();
}

const mode = {
  palette: false,
  enter(stage) {
    this.stage = stage;
    TS.ui.setTools([TS.ui.btn('🏠', 'Hjem', () => TS.ui.home())]);
    this.render();
    TS.audio.say(load().length ? 'mode_galleri' : 'gallery_empty');
  },
  render() {
    const stage = this.stage, list = load().reverse();
    stage.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'gallery';
    if (!list.length) {
      grid.classList.add('empty');
      grid.innerHTML = '<div class="hint"><span>🖍️</span><span>➜</span><span>✅</span></div>';
    }
    for (const item of list) {
      const b = document.createElement('button');
      b.className = 'thumb';
      const img = document.createElement('img'); img.src = item.data; img.alt = 'Tegning'; img.draggable = false;
      b.appendChild(img);
      b.addEventListener('click', () => this.view(item));
      grid.appendChild(b);
    }
    stage.appendChild(grid);
  },
  view(item) {
    TS.audio.sfx.pop();
    const v = document.createElement('div');
    v.className = 'viewer';
    const img = document.createElement('img'); img.src = item.data; img.alt = 'Tegning'; img.draggable = false;
    const row = document.createElement('div'); row.className = 'viewer-row';
    const mk = (icon, label, fn) => { const b = document.createElement('button'); b.className = 'tb'; b.textContent = icon; b.setAttribute('aria-label', label); b.addEventListener('click', fn); row.appendChild(b); return b; };
    const close = () => { v.remove(); };
    mk('⬅️', 'Tilbake', () => { TS.audio.sfx.tap(); close(); });
    mk('📤', 'Del eller last ned', () => share(item));
    // Søppelbøtta må trykkes to ganger, så ingen tegning forsvinner ved et uhell.
    const del = mk('🗑️', 'Slett', () => {
      if (!del.classList.contains('sure')) {
        del.classList.add('sure'); TS.audio.sfx.nope();
        setTimeout(() => del.classList.remove('sure'), 2500);
        return;
      }
      remove(item.id); TS.audio.sfx.poof(); close(); this.render();
    });
    v.appendChild(img); v.appendChild(row);
    this.stage.appendChild(v);
  },
  leave() { this.stage.innerHTML = ''; },
  resize() {}
};

TS.gallery = { add, load, remove, mode, KEY };
})();
