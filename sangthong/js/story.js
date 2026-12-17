'use strict';
/* Sang Thong – historien, del for del. Del 2–4 ligger i story2.js, story3.js og story4.js.
   Hver del har scener. En scene har bakgrunn, figurer og steg.
   Steg:  { n: 'fortellertekst', do: [...], word: 'ordnøkkel' }  eller  { task: 'type', say: '...', ... }
   I teksten blir {sang} til navnet med thai skrift under (se RK.NAMES). {th:ขอบคุณ=Khop khun} er et thai ord inni en norsk setning.
   Både navn og thai ord sies med thai stemme; resten av setningen med norsk stemme (se RK.parts).
   Handlinger i do: ['bg', navn] ['put', id, {x,y,s,flip}] ['go', id, {x,y,s,flip}, ms] ['hide', id] ['show', id] ['kind', id, figur]
                    ['fx', 'poof'|'sparkle', x, y] ['mood', id, 'happy'|'sad'|'scared'|'angry']
   Oppgaver: tapNames, walk, countTap, find, chase, reveal, flap, drag (se js/game.js).
   Scenen er 1600 x 900, bakken er ved y ≈ 800. */
var RK = window.RK = window.RK || {};

/* Innstillinger for spillmotoren. */
RK.GAME = {
  save: 'sangthong-v1',
  titleBg: 'forest',
  title: [['conch', 800, 840, 1.3], ['sangboy', 520, 850, 0.75], ['phanthuratyak', 1280, 860, 1.05, true], ['ngo', 250, 850, 0.9]],
  end: 'Nå har du hørt hele eventyret om Sang Thong!',
};

RK.PARTS = [
  {
    id: 1, title: 'Gullskjellet', th: 'หอยสังข์', tr: 'håi sang', ready: true,
    blurb: 'Dronningen får et barn som bor inni et skjell. En misunnelig kone får dem sendt bort.',
    scenes: [
      {
        id: 'palace', title: 'Kongen og dronningen', bg: 'city',
        actors: {
          yotsawimon: { kind: 'yotsawimon', x: 640, y: 800, s: 1 },
          chanthewi: { kind: 'chanthewi', x: 920, y: 800, s: 0.95 },
          chantha: { kind: 'chantha', x: 1800, y: 800, s: 0.95, flip: true },
        },
        steps: [
          { n: 'For lenge, lenge siden bodde det en konge i Thailand. Han het {yotsawimon}.' },
          { n: 'Dronningen hans het {chanthewi}. Hun var snill og god.', do: [['mood', 'chanthewi', 'happy']] },
          { n: 'Når man hilser på thai, legger man hendene sammen og sier: «{th:สวัสดี=Sawasdi}!»', word: 'sawatdi' },
          { task: 'tapNames', say: 'Trykk på kongen og dronningen, og si hei!', targets: ['yotsawimon', 'chanthewi'] },
          { n: 'Kongen hadde også en annen kone. Hun het {chantha}. Hun var misunnelig. Hun ville være dronning selv.', do: [['go', 'chantha', { x: 1250 }, 1400], ['mood', 'chantha', 'angry']] },
        ],
      },
      {
        id: 'birth', title: 'Et rart barn', bg: 'throne',
        actors: {
          yotsawimon: { kind: 'yotsawimon', x: 520, y: 800, s: 1 },
          chanthewi: { kind: 'chanthewi', x: 860, y: 800, s: 0.95 },
          conch: { kind: 'conch', x: 1040, y: 800, s: 0.8, hide: true },
          chantha: { kind: 'chantha', x: 1380, y: 800, s: 0.9, flip: true },
          hon: { kind: 'hon', x: -200, y: 800, s: 0.95 },
        },
        steps: [
          { n: 'En dag fikk dronningen et barn. Men det var ikke en vanlig baby. Det var et skjell! Et stort, blankt konkylieskjell.', do: [['show', 'conch'], ['fx', 'sparkle', 1040, 700], ['mood', 'yotsawimon', 'scared']], word: 'hoi' },
          { n: 'Alle ble forskrekket. Da la {chantha} en lur plan. Hun ga gull til kongens spåmann.', do: [['mood', 'chantha', 'happy'], ['go', 'hon', { x: 220 }, 1400]] },
          { n: 'Spåmannen sa til kongen: «Skjellet bringer ulykke! Dronningen og skjellet må bort fra byen.» Men det var bare løgn.', do: [['mood', 'hon', 'angry']] },
          { n: 'Kongen trodde på spåmannen. Han ble veldig lei seg. Men han sendte dronningen og skjellet bort.', do: [['mood', 'yotsawimon', 'sad'], ['mood', 'chanthewi', 'sad']] },
        ],
      },
      {
        id: 'oldcouple', title: 'Hos Ta og Yai', bg: 'forest',
        actors: {
          chanthewi: { kind: 'mother', x: 240, y: 800, s: 0.95 },
          conch: { kind: 'conch', x: 420, y: 800, s: 0.6 },
          ta: { kind: 'ta', x: 880, y: 800, s: 0.95, flip: true },
          yai: { kind: 'yai', x: 1080, y: 800, s: 0.9, flip: true },
        },
        steps: [
          { n: 'Dronningen ble kjørt langt, langt bort, og satt av i den store skogen. Skjellet bar hun med seg.', word: 'pa', do: [['mood', 'chanthewi', 'sad']] },
          { n: 'Der møtte hun et gammelt par som dyrket bønner. «Kom og bo hos oss,» sa de.', do: [['go', 'chanthewi', { x: 520 }, 1200], ['go', 'conch', { x: 700 }, 1200], ['mood', 'ta', 'happy'], ['mood', 'yai', 'happy']] },
          { n: 'Bestefar heter «{th:ตา=ta}» på thai.', word: 'ta' },
          { n: 'Og bestemor heter «{th:ยาย=yai}».', word: 'yai' },
          { n: 'Dronningen bodde hos {th:ตา=Ta} og {th:ยาย=Yai} i fem år. Hun passet godt på skjellet sitt. Hver dag gikk hun ut i skogen for å sanke ved og grønnsaker.', do: [['mood', 'chanthewi', 'happy']] },
        ],
      },
      {
        id: 'hens', title: 'Gutten i skjellet', bg: 'forest',
        actors: {
          conch: { kind: 'conch', x: 1040, y: 800, s: 0.7 },
          mat: { kind: 'ricemat', x: 560, y: 830, s: 1 },
          sang: { kind: 'sangboy', x: 1040, y: 800, s: 0.6, hide: true },
          h1: { kind: 'hen', x: 380, y: 790, s: 0.9, hide: true },
          h2: { kind: 'hen', x: 520, y: 770, s: 0.9, flip: true, hide: true },
          h3: { kind: 'hen', x: 660, y: 790, s: 0.9, hide: true },
          h4: { kind: 'hen', x: 780, y: 810, s: 0.9, flip: true, hide: true },
          h5: { kind: 'hen', x: 260, y: 820, s: 0.9, hide: true },
        },
        steps: [
          { n: 'Men vet du hva? Inni skjellet bodde det en liten gutt!', do: [['fx', 'sparkle', 1040, 720]] },
          { n: 'En dag mamma var ute, lå risen til tørk i sola. Ris heter «{th:ข้าว=khao}» på thai.', word: 'khao' },
          { n: 'Da kom det noen ville høner. De begynte å spise av risen!', do: [['show', 'h1'], ['show', 'h2'], ['show', 'h3'], ['show', 'h4'], ['show', 'h5']], word: 'kai' },
          { task: 'reveal', say: 'Trykk på skjellet, så kommer gutten ut!', target: 'conch' },
          { n: 'Ut av skjellet krøp gutten! Han tok en pinne for å jage hønene.', do: [['fx', 'poof', 1040, 700], ['show', 'sang'], ['go', 'sang', { x: 900 }, 600], ['mood', 'sang', 'angry']] },
          { task: 'countTap', say: 'Hjelp gutten å jage bort hønene! Trykk på dem, og tell på thai.', targets: ['h1', 'h2', 'h3', 'h4', 'h5'], hide: true },
          { n: 'Så samlet han opp risen og kokte ris og fisk til mamma. Etterpå krøp han inn i skjellet igjen.', do: [['mood', 'sang', 'happy'], ['go', 'sang', { x: 1040 }, 700], ['hide', 'sang']] },
        ],
      },
      {
        id: 'broken', title: 'Mamma ser ham', bg: 'forest',
        actors: {
          conch: { kind: 'conch', x: 1040, y: 800, s: 0.7 },
          chanthewi: { kind: 'mother', x: -200, y: 800, s: 0.95 },
          sang: { kind: 'sangboy', x: 1040, y: 800, s: 0.6, hide: true },
        },
        steps: [
          { n: 'Mamma kom hjem. «Hvem har laget mat til meg?» undret hun.', do: [['go', 'chanthewi', { x: 420 }, 1400]] },
          { n: 'Neste morgen lot hun som hun gikk ut. Men hun gjemte seg bak et tre og kikket.', do: [['go', 'chanthewi', { x: 150 }, 900]] },
          { n: 'Da kom gutten ut av skjellet for å leke med småstein.', do: [['fx', 'poof', 1040, 700], ['show', 'sang'], ['go', 'sang', { x: 780 }, 800], ['mood', 'sang', 'happy']] },
          { n: 'Mamma skyndte seg bort og knuste skjellet med en pinne. Nå kunne han ikke gjemme seg mer.', do: [['go', 'chanthewi', { x: 1180, flip: true }, 700], ['kind', 'conch', 'conchopen'], ['fx', 'poof', 1040, 760]] },
          { n: 'Gutten gråt over skjellet sitt. Men mamma klemte ham og trøstet ham.', do: [['mood', 'sang', 'sad'], ['go', 'chanthewi', { x: 930 }, 700]], word: 'mae' },
          { n: '«Barnet mitt!» sa mamma. På thai sier man «{th:ลูก=luk}».', do: [['mood', 'sang', 'happy'], ['mood', 'chanthewi', 'happy']], word: 'luk' },
          { n: 'Gutten ble kalt {sang}. «{th:สังข์=Sang}» betyr konkylie. Og eventyret heter {sangthong}: gullskjellet.' },
        ],
      },
      {
        id: 'river', title: 'Elva', bg: 'river',
        actors: {
          chantha: { kind: 'chantha', x: 300, y: 760, s: 0.9 },
          boat: { kind: 'boat', x: 1750, y: 850, s: 0.9 },
          sang: { kind: 'sangboy', x: 1750, y: 800, s: 0.55 },
        },
        steps: [
          { n: 'Men {chantha} fikk høre om gutten. Hun ble redd for at kongen skulle hente dronningen hjem igjen.', do: [['mood', 'chantha', 'angry']] },
          { n: 'Hun lurte kongen en gang til. Og kongen sendte soldater for å ta gutten.' },
          { n: 'Soldatene tok {sang} med seg i en båt, og kastet ham i elva. Mamma gråt og gråt.', do: [['hide', 'chantha'], ['go', 'boat', { x: 900 }, 1800], ['go', 'sang', { x: 900 }, 1800], ['mood', 'sang', 'scared'], ['go', 'sang', { y: 1100 }, 900]], word: 'nam' },
        ],
      },
      {
        id: 'naga', title: 'Slangekongen', bg: 'underwater',
        actors: {
          naga: { kind: 'naga', x: 1100, y: 800, s: 1 },
          sang: { kind: 'sangboy', x: 620, y: 100, s: 0.55 },
          boat: { kind: 'boat', x: 250, y: 780, s: 0.9, hide: true },
        },
        steps: [
          { n: 'Men {sang} druknet ikke! Dypt nede i vannet bodde slangekongen {phuchong}. Han tok imot gutten.', do: [['go', 'sang', { y: 790 }, 1500], ['mood', 'sang', 'happy']] },
          { n: '{phuchong} er en naga. Det er en stor slange som kan trylle. På thai heter den «{th:นาค=nak}».', word: 'nak' },
          { n: 'Slangekongen var snill mot {sang}. Men et menneske kan ikke bo under vann.' },
          { n: 'Så tryllet han fram en båt av gull, full av god mat. Der satte han gutten.', do: [['fx', 'sparkle', 250, 700], ['show', 'boat'], ['go', 'sang', { x: 250, y: 730 }, 900]], word: 'ruea' },
          { n: 'Slangekongen dyttet båten opp til havet.', do: [['bg', 'sea'], ['hide', 'naga'], ['put', 'boat', { x: 250, y: 800 }], ['put', 'sang', { x: 250, y: 750 }]] },
          { task: 'walk', say: 'Trykk på skjermen for å seile gullbåten over havet!', group: ['boat', 'sang'], taps: 6, dx: 170 },
          { n: 'Gullbåten seilte helt alene over havet, til et land langt borte. Hvem bodde der? Det får du høre om i neste del.' },
        ],
      },
    ],
    quiz: [
      { q: 'Hva fikk dronningen i stedet for en vanlig baby?', opts: [{ t: 'Et egg', e: '🥚' }, { t: 'Et skjell', e: '🐚' }, { t: 'En stein', e: '🪨' }], a: 1 },
      { q: 'Hvem bodde inni skjellet?', opts: [{ t: 'En liten gutt', e: '👦' }, { t: 'En fisk', e: '🐟' }, { t: 'En høne', e: '🐔' }], a: 0 },
      { listen: 'hoi', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'skog', e: '🌳' }, { t: 'vann', e: '💧' }, { t: 'skjell', e: '🐚' }], a: 2 },
      { q: 'Hvem bodde dronningen hos i skogen?', opts: [{ t: 'Et gammelt par', e: '👵' }, { t: 'Kongen', e: '👑' }, { t: 'En slange', e: '🐍' }], a: 0 },
      { q: 'Hva jaget gutten bort fra risen?', opts: [{ t: 'Fisker', e: '🐟' }, { t: 'Hjorter', e: '🦌' }, { t: 'Høner', e: '🐔' }], a: 2 },
      { listen: 'mae', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'mamma', e: '👩' }, { t: 'båt', e: '⛵' }, { t: 'ris', e: '🍚' }], a: 0 },
      { q: 'Hvorfor knuste mamma skjellet?', opts: [{ t: 'Hun var sint', e: '😠' }, { t: 'Så gutten ikke kunne gjemme seg mer', e: '🤗' }, { t: 'Hun ville ha gull', e: '✨' }], a: 1 },
      { q: 'Hvem reddet {sang} nede i elva?', opts: [{ t: 'En fugl', e: '🐦' }, { t: 'Slangekongen', e: '🐍' }, { t: 'Spåmannen', e: '🧙' }], a: 1 },
      { listen: 'ruea', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'høne', e: '🐔' }, { t: 'båt', e: '⛵' }, { t: 'bestemor', e: '👵' }], a: 1 },
    ],
  },
];

/* Gjør {navn} og {th:…=…} om til ren norsk tekst (slik den står på skjermen). */
RK.plain = function (text) {
  return text.replace(/\{th:([^=}]+)=([^}]+)\}/g, '$2').replace(/\{(\w+)\}/g, (m, k) => (RK.NAMES[k] ? RK.NAMES[k].no : k));
};
/* Deler en setning i biter som skal sies med norsk og thai stemme.
   «Hei, {sida}!» → [{lang:'no', text:'Hei,'}, {lang:'th', text:'สีดา'}, {lang:'no', text:'!'}] */
RK.parts = function (text) {
  const out = [];
  const re = /\{th:([^=}]+)=([^}]+)\}|\{(\w+)\}/g;
  let last = 0, m;
  const push = (lang, t) => { if (!t) return; const p = out[out.length - 1]; if (p && p.lang === lang) p.text += (lang === 'th' ? ' ' : '') + t; else out.push({ lang, text: t }); };
  while ((m = re.exec(text))) {
    push('no', text.slice(last, m.index));
    if (m[1]) push('th', m[1]);
    else if (RK.NAMES[m[3]]) push('th', RK.NAMES[m[3]].th);
    else push('no', m[3]);
    last = re.lastIndex;
  }
  push('no', text.slice(last));
  return out;
};
/* Tekst som bestemmer navnet på taleklippet: thai biter står i ‹ ›. En helt norsk setning er seg selv. */
/* Barnet hilser på en figur: «Sawasdi, Sida!», helt på thai. */
RK.hello = (k) => `{th:สวัสดี=Sawasdi}, {${k}}!`;
RK.speechKey = function (text) {
  return RK.parts(text).map((p) => (p.lang === 'th' ? '‹' + p.text + '›' : p.text)).join('');
};
/* Faste setninger spillet sier. */
RK.LINES = {
  welcome: 'Velkommen til eventyret om {sangthong}! Det er et gammelt eventyr fra Thailand, om en prins som ble født i et skjell.',
  right: 'Riktig! Så flink du er!',
  wrong: 'Nesten! Prøv en gang til.',
  quizStart: 'Nå skal vi se hva du husker!',
  done: 'Hurra! Du klarte hele delen! Du har fått en stjerne, og nye thai-ord i ordboka di.',
  doneAll: 'Hurra! Nå har du hørt hele eventyret om {sangthong}! Du har fått en stjerne, og nye thai-ord i ordboka di.',
  means: 'Det betyr',
  notHere: 'Ikke her!',
  found: 'Der er den!',
  tapAgain: 'Trykk igjen!',
  soon: 'Denne delen kommer snart!',
  book: 'Her er ordboka di. Trykk på et ord for å høre det på thai.',
};
if (typeof module !== 'undefined') module.exports = RK;
