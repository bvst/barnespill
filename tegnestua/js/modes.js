'use strict';
/* Tegnestua – «Tegn fritt» og «Trylletegning» (det samme tegnearket, med og uten speiling). */
(function () {
function paintMode(cfg) {
  const tool = Object.assign({ color: '#F4433A', size: 1, kind: 'pen', stamp: '⭐' }, cfg.start);
  let paper = null, stage = null, symIdx = 0, popup = null, guides = null;
  const B = {};

  function newPaper() {
    if (paper) paper.destroy();
    const s = TS.Paper.sizeFor(stage.clientWidth, stage.clientHeight);
    paper = new TS.Paper({ w: s.w, h: s.h, bg: cfg.bg, tool, sym: cfg.syms ? cfg.syms[symIdx].sym : null, onStroke: closePopup });
    stage.appendChild(paper.el); paper.fit(stage);
    guides = null; drawGuides();
  }
  // Svake hjelpelinjer som viser hvor speilene står
  function drawGuides() {
    if (!cfg.syms) return;
    if (!guides) { guides = document.createElement('canvas'); guides.className = 'guides'; guides.width = 600; guides.height = Math.round(600 * paper.h / paper.w); paper.el.appendChild(guides); }
    const c = guides.getContext('2d'), w = guides.width, h = guides.height, s = cfg.syms[symIdx].sym;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.setLineDash([6, 10]);
    const n = s.rot * (s.mirror ? 2 : 1), R = Math.hypot(w, h);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + k * 2 * Math.PI / n;
      if (n === 2 && k === 1) continue;
      c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R); c.stroke();
      if (n === 2) { c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h); c.stroke(); }
    }
  }

  function closePopup() { if (popup) { popup.remove(); popup = null; } }
  function openPopup() {
    closePopup();
    popup = document.createElement('div');
    popup.className = 'popup';
    for (const s of TS.STAMPS) {
      const b = document.createElement('button');
      b.textContent = s; b.className = 'tb' + (s === tool.stamp ? ' on' : '');
      b.addEventListener('click', () => { tool.stamp = s; B.k_stamp.textContent = s; TS.audio.sfx.pop(); closePopup(); });
      popup.appendChild(b);
    }
    stage.appendChild(popup);
  }

  function refresh() {
    for (const k of cfg.kinds) B['k_' + k].classList.toggle('on', tool.kind === k);
    for (let i = 0; i < 3; i++) B['s' + i].classList.toggle('on', tool.size === i);
    if (cfg.syms) cfg.syms.forEach((s, i) => B['m' + i].classList.toggle('on', symIdx === i));
  }

  function build() {
    const U = TS.ui, A = TS.audio, list = [U.btn('🏠', 'Hjem', () => U.home())];
    const KINDS = { pen: ['🖌️', 'Pensel'], glitter: ['✨', 'Glitter'], stamp: [tool.stamp, 'Stempel'], eraser: ['🧽', 'Viskelær'] };
    for (const k of cfg.kinds) {
      B['k_' + k] = U.btn(KINDS[k][0], KINDS[k][1], () => {
        const again = tool.kind === k;
        tool.kind = k; A.sfx.tap(); refresh();
        if (k === 'stamp' && (again || !popup)) openPopup(); else closePopup();
      });
      list.push(B['k_' + k]);
    }
    if (cfg.syms) cfg.syms.forEach((s, i) => {
      B['m' + i] = U.btn(s.icon, s.label, () => { symIdx = i; paper.sym = s.sym; drawGuides(); A.sfx.sparkle(); refresh(); });
      list.push(B['m' + i]);
    });
    ['Tynn', 'Middels', 'Tykk'].forEach((label, i) => {
      B['s' + i] = U.btn('', label, () => { tool.size = i; A.sfx.tap(); refresh(); });
      B['s' + i].innerHTML = '<i class="dot d' + i + '"></i>';
      list.push(B['s' + i]);
    });
    list.push(U.btn('↩️', 'Angre', () => { if (paper.undo()) A.sfx.undo(); else A.sfx.nope(); }));
    list.push(U.btn('🗑️', 'Nytt ark', () => { if (paper.marks) { paper.clear(); A.sfx.swoosh(); } else A.sfx.nope(); }));
    list.push(U.btn('✅', 'Ferdig – lagre i Mine tegninger', () => {
      if (!paper.marks) { A.sfx.nope(); A.say('empty'); return; }
      TS.gallery.add(paper.export(1100)); U.saved();
    }, 'save'));
    U.setTools(list);
    refresh();
  }

  return {
    palette: true, tool,
    get paper() { return paper; },
    enter(st) {
      stage = st;
      build();
      if (!paper || (!paper.marks && paper.misfit(stage))) newPaper();
      else { stage.appendChild(paper.el); paper.fit(stage); }
      TS.audio.say('mode_' + cfg.id);
    },
    leave() { closePopup(); paper.freeUndo(); paper.el.remove(); },
    resize() {
      if (!paper.marks && !paper.canUndo() && paper.misfit(stage)) newPaper(); else paper.fit(stage);
    },
    onColor() { if (tool.kind === 'eraser') tool.kind = 'pen'; closePopup(); refresh(); }
  };
}

TS.modes = {
  fritt: paintMode({ id: 'fritt', bg: '#ffffff', kinds: ['pen', 'glitter', 'stamp', 'eraser'] }),
  tryll: paintMode({
    id: 'tryll', bg: '#1b1540', kinds: ['pen', 'glitter'], start: { color: 'rainbow' },
    syms: [
      { icon: '🦋', label: 'Speil', sym: { rot: 1, mirror: true } },
      { icon: '🌸', label: 'Blomst', sym: { rot: 3, mirror: true } },
      { icon: '❄️', label: 'Snøkrystall', sym: { rot: 6, mirror: true } }
    ]
  })
};
})();
