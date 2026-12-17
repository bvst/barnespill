'use strict';
// Tegninger (SVG) til «Hos Yai i Thailand». Det som finnes som emoji (🥭 🍌 🥥 🍉 🌶️ 🐃 …) tegnes ikke her.
// Alle har viewBox 0 0 100 100 (huset og scenene er bredere).
var TAU_ = Math.PI * 2;
window.ART = {
  yai: `<svg viewBox="0 0 100 120"><g>
    <path d="M28 118 L32 70 Q50 60 68 70 L72 118 Z" fill="#7b2d8b"/>
    <path d="M30 118 L33 96 L67 96 L70 118 Z" fill="#a63f2c"/>
    <path d="M33 96 L67 96" stroke="#f2c14e" stroke-width="3"/>
    <path d="M32 72 Q50 64 68 72 L66 82 Q50 76 34 82 Z" fill="#c33"/>
    <ellipse cx="22" cy="86" rx="7" ry="14" fill="#7b2d8b" transform="rotate(20 22 86)"/>
    <ellipse cx="78" cy="86" rx="7" ry="14" fill="#7b2d8b" transform="rotate(-20 78 86)"/>
    <circle cx="50" cy="42" r="21" fill="#c98a5a"/>
    <path d="M29 40 Q30 18 50 18 Q70 18 71 40 Q66 28 50 27 Q34 28 29 40 Z" fill="#d9d9d9"/>
    <circle cx="50" cy="16" r="8" fill="#d9d9d9"/>
    <circle cx="42" cy="42" r="2.6" fill="#2b2140"/><circle cx="58" cy="42" r="2.6" fill="#2b2140"/>
    <path d="M38 37 Q42 35 46 37 M54 37 Q58 35 62 37" stroke="#8a5a3a" stroke-width="1.5" fill="none"/>
    <path d="M42 52 Q50 58 58 52" stroke="#2b2140" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="36" cy="49" r="3.5" fill="#e88" opacity=".6"/><circle cx="64" cy="49" r="3.5" fill="#e88" opacity=".6"/>
  </g></svg>`,
  monk: `<svg viewBox="0 0 100 120">
    <path d="M24 118 L30 66 Q50 56 70 66 L76 118 Z" fill="#f28c28"/>
    <path d="M30 66 Q46 62 58 72 L76 118 L60 118 Z" fill="#e0701a"/>
    <ellipse cx="50" cy="92" rx="15" ry="9" fill="#3a3a3a"/>
    <ellipse cx="50" cy="88" rx="15" ry="5" fill="#555"/>
    <circle cx="50" cy="40" r="20" fill="#c98a5a"/>
    <path d="M31 36 Q50 16 69 36" fill="#b07a4f"/>
    <path d="M42 41 Q44 43 46 41 M54 41 Q56 43 58 41" stroke="#2b2140" stroke-width="2" fill="none"/>
    <path d="M44 50 Q50 54 56 50" stroke="#2b2140" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`,
  house: `<svg viewBox="0 0 200 150">
    <g fill="#6b4226">
      <rect x="30" y="80" width="8" height="62"/><rect x="80" y="80" width="8" height="62"/><rect x="130" y="80" width="8" height="62"/><rect x="164" y="80" width="8" height="62"/>
    </g>
    <rect x="22" y="58" width="158" height="34" fill="#a0673b"/>
    <g stroke="#7d4b27" stroke-width="2"><path d="M22 66 H180 M22 74 H180 M22 82 H180"/></g>
    <rect x="70" y="64" width="18" height="16" fill="#3d2a1c"/><rect x="120" y="64" width="18" height="16" fill="#3d2a1c"/>
    <path d="M10 60 L100 14 L190 60 Z" fill="#b3462f"/>
    <path d="M10 60 L100 14 L190 60" stroke="#7a2a1a" stroke-width="3" fill="none"/>
    <path d="M100 14 L100 4" stroke="#7a2a1a" stroke-width="3"/>
    <g stroke="#6b4226" stroke-width="4"><path d="M176 92 L196 142"/><path d="M180 104 H190 M184 116 H194 M188 128 H198"/></g>
    <rect x="44" y="118" width="40" height="8" rx="2" fill="#c9a46b"/>
    <path d="M44 126 L48 142 M80 126 L76 142" stroke="#8a6a3b" stroke-width="3"/>
  </svg>`,
  spirit: `<svg viewBox="0 0 100 120">
    <rect x="45" y="70" width="10" height="48" fill="#ddd"/>
    <rect x="22" y="64" width="56" height="8" fill="#e9c46a"/>
    <rect x="30" y="34" width="40" height="30" fill="#f4d58d"/>
    <rect x="42" y="42" width="16" height="22" fill="#b3462f"/>
    <path d="M20 36 L50 8 L80 36 Z" fill="#c0392b"/>
    <path d="M50 8 L50 0 M20 36 L14 30 M80 36 L86 30" stroke="#e9c46a" stroke-width="3"/>
    <circle cx="28" cy="60" r="4" fill="#ff6fa5"/><circle cx="72" cy="60" r="4" fill="#ffd23f"/>
  </svg>`,
  kratip: `<svg viewBox="0 0 100 100">
    <path d="M30 24 Q50 6 70 24" stroke="#8a5a2b" stroke-width="5" fill="none"/>
    <path d="M26 30 Q50 22 74 30 L70 86 Q50 96 30 86 Z" fill="#d8a657"/>
    <g stroke="#a87a35" stroke-width="2"><path d="M28 44 Q50 50 72 44 M29 58 Q50 64 71 58 M30 72 Q50 78 70 72"/><path d="M40 28 L38 90 M50 26 L50 92 M60 28 L62 90"/></g>
    <ellipse cx="50" cy="30" rx="24" ry="6" fill="#b8863f"/>
    <rect x="26" y="84" width="48" height="8" rx="3" fill="#8a5a2b"/>
  </svg>`,
  stickyrice: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="62" rx="34" ry="26" fill="#fbf7ec"/><g fill="#e9e2cc">${Array.from({ length: 22 }, (_, i) => `<ellipse cx="${24 + (i * 37) % 52}" cy="${44 + (i * 23) % 36}" rx="4" ry="2" transform="rotate(${i * 40} ${24 + (i * 37) % 52} ${44 + (i * 23) % 36})"/>`).join('')}</g></svg>`,
  papaya: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="54" rx="26" ry="38" fill="#8bc34a" transform="rotate(-20 50 54)"/><ellipse cx="54" cy="56" rx="17" ry="30" fill="#ff8c42" transform="rotate(-20 54 56)"/><g fill="#2b2140">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${50 + i * 2}" cy="${40 + i * 6}" r="3"/>`).join('')}</g></svg>`,
  durian: `<svg viewBox="0 0 100 100"><path d="M50 8 L50 20" stroke="#6b4226" stroke-width="5"/><ellipse cx="50" cy="58" rx="36" ry="34" fill="#a3b236"/><g fill="#7f8c1d">${Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 10 + (i % 4) * 7; const x = 50 + Math.cos(a) * r, y = 58 + Math.sin(a) * r * 0.9; return `<path d="M${x - 4} ${y + 3} L${x} ${y - 6} L${x + 4} ${y + 3} Z"/>`; }).join('')}</g></svg>`,
  mangosteen: `<svg viewBox="0 0 100 100"><circle cx="50" cy="58" r="32" fill="#5b1f4b"/><circle cx="42" cy="48" r="8" fill="#7d3a6a" opacity=".6"/><path d="M50 28 Q36 14 30 26 Q42 30 50 28 Q58 12 70 24 Q60 30 50 28 Q44 20 50 14 Q56 20 50 28" fill="#4a7d2e"/></svg>`,
  rambutan: `<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="28" fill="#e63946"/><g stroke="#2a9d3f" stroke-width="3" stroke-linecap="round">${Array.from({ length: 22 }, (_, i) => { const a = i * TAU_ / 22; return `<path d="M${50 + Math.cos(a) * 27} ${56 + Math.sin(a) * 27} q${Math.cos(a + 0.6) * 9} ${Math.sin(a + 0.6) * 9} ${Math.cos(a) * 12} ${Math.sin(a) * 12}"/>`; }).join('')}</g></svg>`,
  lime: `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="30" fill="#7cc242"/><circle cx="50" cy="54" r="22" fill="#c8ec8a"/><g stroke="#7cc242" stroke-width="3">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M50 54 L${50 + Math.cos(i * 1.047) * 22} ${54 + Math.sin(i * 1.047) * 22}"/>`).join('')}</g></svg>`,
  cassava: `<svg viewBox="0 0 100 100"><g fill="#7a4a2a">${[[-28, 60], [0, 66], [26, 58]].map(([dx, h]) => `<path d="M50 30 Q${50 + dx} 50 ${50 + dx * 1.3} ${30 + h} Q${50 + dx * 0.8} 54 46 32 Z"/>`).join('')}</g><path d="M50 32 L50 6" stroke="#4a7d2e" stroke-width="4"/><g fill="#4caf50">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${50 + Math.cos(-1.57 + (i - 2) * 0.6) * 16}" cy="${10 + Math.sin(-1.57 + (i - 2) * 0.6) * 10 + 10}" rx="4" ry="12" transform="rotate(${(i - 2) * 34} ${50 + Math.cos(-1.57 + (i - 2) * 0.6) * 16} ${20 + Math.sin(-1.57 + (i - 2) * 0.6) * 10})"/>`).join('')}</g></svg>`,
  sugarcane: `<svg viewBox="0 0 100 100"><g>${[30, 50, 70].map((x, i) => `<rect x="${x - 5}" y="${20 + i * 6}" width="10" height="${76 - i * 6}" rx="3" fill="#b5c94a"/>${[40, 60, 80].map((y) => `<rect x="${x - 6}" y="${y}" width="12" height="3" fill="#8a9a2a"/>`).join('')}<path d="M${x} ${20 + i * 6} q-14 -10 -20 -4 M${x} ${20 + i * 6} q14 -12 20 -4" stroke="#4caf50" stroke-width="4" fill="none"/>`).join('')}</g></svg>`,
  bangfai: `<svg viewBox="0 0 100 120"><rect x="38" y="20" width="24" height="80" rx="6" fill="#d8b56a"/><g class="stripes"><rect x="38" y="34" width="24" height="8" fill="var(--s1,#e63946)"/><rect x="38" y="52" width="24" height="8" fill="var(--s2,#ffd23f)"/><rect x="38" y="70" width="24" height="8" fill="var(--s3,#2a9d8f)"/></g><path d="M38 20 L50 0 L62 20 Z" fill="var(--s1,#e63946)"/><path d="M48 100 L46 120 M52 100 L54 120" stroke="#8a6a3b" stroke-width="3"/><path d="M62 92 L96 8" stroke="#8a6a3b" stroke-width="3"/></svg>`,
  krathong: `<svg viewBox="0 0 100 100">
    <ellipse cx="50" cy="76" rx="40" ry="12" fill="var(--k0,#c9b38a)"/>
    <g class="k1" fill="#3f9b45">${Array.from({ length: 10 }, (_, i) => `<path d="M${16 + i * 7.6} 74 L${19.8 + i * 7.6} 56 L${23.6 + i * 7.6} 74 Z"/>`).join('')}</g>
    <g class="k2">${[[34, 58, '#ff6fa5'], [50, 54, '#ffd23f'], [66, 58, '#ff6fa5'], [42, 62, '#fff'], [58, 62, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.5" fill="#f2a900"/>`).join('')}</g>
    <g class="k3"><rect x="47" y="30" width="6" height="22" fill="#fff6c8"/><path class="flame" d="M50 18 Q56 26 50 30 Q44 26 50 18" fill="#ffb627"/></g>
    <g class="k4" stroke="#8a5a2b" stroke-width="2"><path d="M40 52 L36 28 M60 52 L64 28"/><circle cx="36" cy="28" r="1.8" fill="#e63946"/><circle cx="64" cy="28" r="1.8" fill="#e63946"/></g>
  </svg>`,
  baht10: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#d9a441"/><circle cx="50" cy="50" r="34" fill="#cfd4d8"/><text x="50" y="62" text-anchor="middle" font-size="34" font-weight="900" fill="#555" font-family="system-ui">10</text></svg>`,
  sickle: `<svg viewBox="0 0 100 100"><path d="M30 80 Q20 30 60 18 Q86 14 88 34 Q70 22 54 32 Q36 46 42 78 Z" fill="#b8c2cc" stroke="#7a8590" stroke-width="2"/><rect x="26" y="74" width="12" height="24" rx="4" fill="#8a5a2b"/></svg>`,
  shoes: `<svg viewBox="0 0 100 100"><path d="M10 62 Q10 46 26 48 L40 54 Q46 58 46 66 L46 72 L10 72 Z" fill="#3a7bd5"/><path d="M54 62 Q54 46 70 48 L84 54 Q90 58 90 66 L90 72 L54 72 Z" fill="#3a7bd5"/><path d="M8 74 H48 M52 74 H92" stroke="#fff" stroke-width="4"/></svg>`,
  shoesOn: `<svg viewBox="0 0 100 100"><path d="M20 10 V50 Q20 60 30 60 L46 62 Q52 64 52 72 V78 H16 V10 Z" fill="#ffd7b5"/><path d="M14 58 Q14 50 26 52 L44 58 Q54 62 54 72 V80 H14 Z" fill="#3a7bd5"/><path d="M60 10 V50 Q60 60 70 60 L86 62 Q92 64 92 72 V78 H56 V10 Z" fill="#ffd7b5"/><path d="M54 58 Q54 50 66 52 L84 58 Q94 62 94 72 V80 H54 Z" fill="#3a7bd5"/></svg>`,
  feetOk: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="70" rx="38" ry="16" fill="#c9a46b"/><circle cx="50" cy="28" r="14" fill="#ffd7b5"/><path d="M34 44 Q50 38 66 44 L70 70 L30 70 Z" fill="#ff7b2e"/><path d="M30 70 Q50 84 78 74 Q84 70 76 66 L60 66" fill="#2b2140"/></svg>`,
  feetBad: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="70" rx="38" ry="16" fill="#c9a46b"/><circle cx="26" cy="30" r="14" fill="#ffd7b5"/><path d="M12 46 Q26 40 40 46 L40 72 L14 72 Z" fill="#ff7b2e"/><path d="M38 66 H86 V74 H38 Z" fill="#2b2140"/><ellipse cx="88" cy="68" rx="6" ry="9" fill="#ffd7b5"/><text x="88" y="40" font-size="22" text-anchor="middle">❌</text></svg>`,
  temple: `<svg viewBox="0 0 120 100"><rect x="20" y="56" width="80" height="40" fill="#fff4d6"/><g fill="#b3462f"><path d="M10 58 L60 20 L110 58 Z"/><path d="M22 46 L60 6 L98 46 Z"/></g><path d="M60 6 L60 -6" stroke="#e9c46a" stroke-width="4"/><rect x="50" y="68" width="20" height="28" fill="#e9c46a"/><path d="M10 58 L4 50 M110 58 L116 50 M22 46 L16 38 M98 46 L104 38" stroke="#e9c46a" stroke-width="4"/></svg>`
};
