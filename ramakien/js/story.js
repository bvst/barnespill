'use strict';
/* Ramakien – historien, del for del.
   Hver del har scener. En scene har bakgrunn, figurer og steg.
   Steg:  { n: 'fortellertekst', do: [...], word: 'ordnøkkel' }  eller  { task: 'type', say: '...', ... }
   I teksten blir {ram} til navnet med thai skrift under (se RK.NAMES). {th:ขอบคุณ=Khop khun} er et thai ord inni en norsk setning.
   Både navn og thai ord sies med thai stemme; resten av setningen med norsk stemme (se RK.parts).
   Handlinger i do: ['bg', navn] ['put', id, {kind,x,y,s,flip,hide}] ['go', id, {x,y,s,flip}, ms]
                    ['hide', id] ['show', id] ['kind', id, figur] ['fx', 'poof'|'sparkle'|'arrow'|'ring', x, y, x2, y2] ['mood', id, 'happy'|'sad'|'scared'|'angry']
   Scenen er 1600 x 900, bakken er ved y ≈ 790. */
var RK = window.RK = window.RK || {};

RK.PARTS = [
  {
    id: 1, title: 'Gullhjorten', th: 'กวางทอง', tr: 'kwaang tång', ready: true,
    blurb: 'Trollkongen Totsakan lurer Pra Ram med en hjort av gull – og tar prinsesse Sida med seg.',
    scenes: [
      {
        id: 'ayutthaya', title: 'Byen Ayutthaya', bg: 'city',
        actors: {
          ram: { kind: 'ram', x: 800, y: 800, s: 1 },
          lak: { kind: 'lak', x: 560, y: 800, s: 0.95 },
          sida: { kind: 'sida', x: 1040, y: 800, s: 0.95 },
          king: { kind: 'king', x: 1300, y: 800, s: 1, hide: true },
        },
        steps: [
          { n: 'For lenge, lenge siden lå det en vakker by. Den het {ayutthaya}.' },
          { n: 'Der bodde den gode kong {totsarot}, og sønnen hans, prins {ram}.', do: [['go', 'king', { x: 1330 }, 1], ['show', 'king']], word: 'chaochai' },
          { n: '{ram} var en modig og snill prins. Huden hans var grønn, slik man alltid tegner ham i Thailand.', word: 'racha', do: [['hide', 'king']] },
          { n: '{ram} hadde en lillebror som het {lak}. De to brødrene var alltid sammen.', word: 'nongchai' },
          { n: 'Og {ram} var gift med den vakre prinsessen {sida}.', word: 'chaoying' },
          { n: 'Når man hilser på thai, legger man hendene sammen og sier: «{th:สวัสดี=Sawasdi}!»', word: 'sawatdi' },
          { task: 'tapNames', say: 'Trykk på hver av dem, og si hei!', targets: ['lak', 'ram', 'sida'] },
        ],
      },
      {
        id: 'promise', title: 'Løftet', bg: 'throne',
        actors: {
          king: { kind: 'king', x: 800, y: 790, s: 1.05 },
          queen: { kind: 'queen', x: 1120, y: 790, s: 0.95, flip: true },
          ram: { kind: 'ram', x: 420, y: 800, s: 1 },
        },
        steps: [
          { n: 'Kongen hadde flere dronninger. En av dem het dronning {kaiyakesi}.' },
          { n: 'En gang, i et stort slag mot et troll, brakk akselen på kongens vogn. Da stakk {kaiyakesi} armen sin inn der akselen hadde vært, så vogna kunne kjøre videre. Slik hjalp hun kongen å vinne.' },
          { n: 'Som takk lovte kongen henne ett ønske. Hva hun ville.' },
          { n: 'Nå sa hun: «Jeg ønsker at min sønn, {prot}, skal bli konge. Og at {ram} må bo i skogen i fjorten år!»', do: [['mood', 'queen', 'angry'], ['go', 'queen', { x: 1040 }, 800]] },
          { n: 'Kongen ble veldig lei seg. Men et løfte må man holde.', do: [['mood', 'king', 'sad']] },
          { n: '{ram} var ikke sint. Han ville at faren skulle holde løftet sitt. Så han gjorde seg klar til å dra.', do: [['mood', 'king', 'sad']] },
        ],
      },
      {
        id: 'toforest', title: 'Inn i skogen', bg: 'road',
        actors: {
          lak: { kind: 'lak', x: 180, y: 800, s: 0.8 },
          ram: { kind: 'ram', x: 330, y: 800, s: 0.85 },
          sida: { kind: 'sida', x: 470, y: 800, s: 0.8 },
        },
        steps: [
          { n: '{lak} og {sida} ville ikke la {ram} gå alene. «Vi blir med deg!» sa de.' },
          { n: 'Så gikk de tre ut av byen, og langt inn i den store skogen.', word: 'pa' },
          { task: 'walk', say: 'Trykk på skjermen for å gå inn i skogen!', group: ['lak', 'ram', 'sida'], taps: 6, dx: 160 },
        ],
      },
      {
        id: 'forest', title: 'Hytta i skogen', bg: 'forest',
        actors: {
          ram: { kind: 'ram', x: 560, y: 800, s: 0.95 },
          lak: { kind: 'lak', x: 330, y: 800, s: 0.9 },
          sida: { kind: 'sida', x: 780, y: 800, s: 0.9 },
          samma: { kind: 'samma', x: 1800, y: 800, s: 0.95, flip: true },
        },
        steps: [
          { n: 'I skogen bygde de en liten hytte. Der bodde de, og der var de glade.', do: [['mood', 'sida', 'happy']] },
          { n: '{ram} hadde en sterk bue. Ingen kunne skyte så godt som ham.', word: 'thanu' },
          { n: 'En dag kom en trolldame forbi. Hun het {samma}. Hun var søster til trollkongen.', do: [['go', 'samma', { x: 1200 }, 1600]] },
          { n: 'På thai heter troll «{th:ยักษ์=jak}». Det er det samme ordet som i navnet på dette spillet!', word: 'yak' },
          { n: '{samma} ville gifte seg med {ram}. Men han hadde jo {sida}! Da ble trolldama sint, og {lak} straffet henne hardt og jaget henne bort.', do: [['mood', 'samma', 'angry'], ['go', 'lak', { x: 980 }, 900]] },
          { n: 'Sint og lei seg fløy {samma} hjem til broren sin, langt over havet, for å klage til ham.', do: [['go', 'samma', { x: 1900, y: 200, s: 0.5 }, 1500], ['go', 'lak', { x: 330 }, 900]] },
        ],
      },
      {
        id: 'longka', title: 'Trollkongen', bg: 'longka',
        actors: {
          totsakan: { kind: 'totsakan', x: 800, y: 820, s: 1.05 },
          samma: { kind: 'samma', x: 1260, y: 800, s: 0.8, flip: true },
          marit: { kind: 'marit', x: 300, y: 800, s: 0.85, hide: true },
        },
        steps: [
          { n: 'Langt borte, på øya {longka} midt i havet, bodde trollkongen {totsakan}.', word: 'thale' },
          { n: '{totsakan} var et stort og sterkt troll. Han hadde tjue armer, og ti ansikter!', word: 'na' },
          { task: 'count', say: 'Tell ansiktene til {totsakan} på thai! Trykk på hvert ansikt.', target: 'totsakan' },
          { n: 'Ti heter «{th:สิบ=sip}» på thai. Navnet {totsakan} betyr faktisk «han med de ti halsene».', word: 'sip' },
          { n: '{samma} fortalte broren om den vakre {sida}. Da ville {totsakan} ha {sida} til seg selv!', do: [['mood', 'totsakan', 'angry']] },
          { n: 'Han kalte på trollet {marit}, og sammen la de en lur plan.', do: [['show', 'marit'], ['go', 'marit', { x: 420 }, 700]] },
        ],
      },
      {
        id: 'deer', title: 'Gullhjorten', bg: 'forest',
        actors: {
          b1: { kind: 'bush', x: 980, y: 800, s: 1 },
          b2: { kind: 'bush', x: 1180, y: 790, s: 1.1 },
          b3: { kind: 'bush', x: 1400, y: 800, s: 1 },
          b4: { kind: 'bush', x: 230, y: 805, s: 0.9 },
          deer: { kind: 'deer', x: 1180, y: 790, s: 0.9, hide: true },
          ram: { kind: 'ram', x: 520, y: 800, s: 0.9 },
          sida: { kind: 'sida', x: 720, y: 800, s: 0.85 },
          lak: { kind: 'lak', x: 360, y: 800, s: 0.85 },
        },
        steps: [
          { n: '{marit} gjemte seg i skogen og forvandlet seg til en hjort. En hjort av gull!', word: 'kwang' },
          { n: 'Gull heter «{th:ทอง=tong}» på thai. Gullhjorten heter derfor «{th:กวางทอง=kwang tong}».', word: 'thong' },
          { task: 'find', say: 'Hvor er gullhjorten? Trykk på buskene og finn den!', bushes: ['b4', 'b1', 'b3', 'b2'], hideIn: 'b2', deer: 'deer' },
          { n: '«Å, så vakker!» sa {sida}. «Kan du fange den til meg?»', word: 'suai', do: [['mood', 'sida', 'happy']] },
        ],
      },
      {
        id: 'chase', title: 'Jakten', bg: 'forest2',
        actors: {
          deer: { kind: 'deer', x: 1100, y: 790, s: 0.85 },
          ram: { kind: 'ram', x: 300, y: 800, s: 0.9 },
          marit: { kind: 'marit', x: 1100, y: 800, s: 0.85, hide: true },
        },
        steps: [
          { n: '{ram} ba {lak} passe godt på {sida}. Så løp han etter gullhjorten, dypt inn i skogen.' },
          { task: 'chase', say: 'Hjorten hopper rundt! Trykk på den for å følge etter.', target: 'deer', hunter: 'ram', spots: [[1350, 760, 0.8], [700, 790, 0.85], [1200, 780, 0.8]] },
          { n: 'Hjorten var altfor rask. Da skjøt {ram} en pil med buen sin.', do: [['go', 'ram', { x: 500 }, 500], ['fx', 'arrow', 640, 600, 1150, 640]] },
          { n: 'Pang! Med én gang ble hjorten til trollet {marit} igjen!', do: [['fx', 'poof', 1200, 620], ['hide', 'deer'], ['put', 'marit', { x: 1200, y: 800 }], ['show', 'marit'], ['mood', 'marit', 'scared']] },
          { n: 'Men {marit} lurte dem: Han ropte med stemmen til {ram}: «{th:ลักษมณ์=Lak}! Hjelp meg!»', word: 'chuai' },
        ],
      },
      {
        id: 'hermit', title: 'Eremitten', bg: 'forest',
        actors: {
          sida: { kind: 'sida', x: 700, y: 800, s: 0.9 },
          lak: { kind: 'lak', x: 460, y: 800, s: 0.9 },
          hermit: { kind: 'hermit', x: 1800, y: 800, s: 0.95, flip: true },
          totsakan: { kind: 'totsakan', x: 1150, y: 820, s: 0.9, hide: true, flip: true },
        },
        steps: [
          { n: '{sida} hørte ropet og ble redd. «Løp, {th:ลักษมณ์=Lak}! Du må hjelpe broren din!»', do: [['mood', 'sida', 'scared']] },
          { n: '{lak} ville egentlig ikke gå. Men {sida} ba og ba. Til slutt løp han av sted.', do: [['go', 'lak', { x: -300 }, 1400]] },
          { n: 'Nå var {sida} helt alene ved hytta.' },
          { n: 'Da kom en gammel eremitt gående. Eremitter er snille vismenn som bor i skogen.', word: 'ruesi', do: [['go', 'hermit', { x: 1150 }, 1800]] },
          { n: 'Eremitten sa: «Du er altfor vakker for {ram}. Du burde heller være dronningen til {totsakan}!»' },
          { n: '{sida} ble sint: «Jeg er kona til {ram}. Gå din vei!»', do: [['mood', 'sida', 'angry']] },
          { task: 'reveal', say: 'Men er det en ekte eremitt? Trykk på ham og se!', target: 'hermit' },
          { n: 'Det var trollkongen {totsakan} i forkledning! Han ble så sint at han ble seg selv igjen.', do: [['fx', 'poof', 1150, 600], ['hide', 'hermit'], ['show', 'totsakan'], ['mood', 'totsakan', 'angry']] },
          { n: 'Han grep {sida}, og fløy av sted med henne, høyt opp over trærne.', do: [['go', 'totsakan', { x: 820, y: 760 }, 700], ['go', 'sida', { x: 850, y: 560, s: 0.7 }, 700], ['go', 'totsakan', { x: 1900, y: 250, s: 0.5 }, 2200], ['go', 'sida', { x: 1940, y: 120, s: 0.35 }, 2200]] },
        ],
      },
      {
        id: 'sadayu', title: 'Fuglen Sadayu', bg: 'sky',
        actors: {
          totsakan: { kind: 'totsakan', x: 1150, y: 600, s: 0.6, flip: true, fly: true },
          sida: { kind: 'sida', x: 1265, y: 600, s: 0.45, fly: true },
          sadayu: { kind: 'sadayu', x: 420, y: 830, s: 0.8 },
        },
        steps: [
          { n: 'Men en stor fugl så dem. Det var fuglekongen {sadayu}, en god venn av {totsarot}.', word: 'nok' },
          { task: 'flap', say: 'Hjelp {sadayu} å fly opp til {totsakan}! Trykk fort, fort!', bird: 'sadayu', taps: 8, to: [900, 560] },
          { n: '{sadayu} kjempet modig med de store vingene og det skarpe nebbet.', do: [['go', 'sadayu', { x: 980, y: 520 }, 300], ['go', 'sadayu', { x: 880, y: 580 }, 300], ['go', 'sadayu', { x: 960, y: 540 }, 300]] },
          { n: '{totsakan} var nesten slått! Da ropte {sadayu}: «Jeg er ikke redd for noen. Bare for gudene {isuan} og {narai}, og for ringen på fingeren til {sida}!»' },
          { n: 'Det var dumt sagt. {totsakan} tok ringen fra fingeren til {sida}, og kastet den på fuglen.', word: 'waen', do: [['fx', 'ring', 1120, 520, 940, 540]] },
          { n: 'Ringen traff {sadayu}, og vingen hans brakk. Han falt ned i skogen. Men han holdt fast på ringen.', do: [['mood', 'sadayu', 'sad'], ['go', 'sadayu', { x: 700, y: 1150 }, 1600]] },
          { n: '{totsakan} fløy videre med {sida}, over havet til {longka}.', do: [['go', 'totsakan', { x: 1900, y: 300 }, 2000], ['go', 'sida', { x: 1930, y: 200 }, 2000]] },
        ],
      },
      {
        id: 'garden', title: 'Hagen Suan Khwan', bg: 'garden',
        actors: {
          sida: { kind: 'sida', x: 800, y: 800, s: 0.95 },
        },
        steps: [
          { n: 'I {longka} satte {totsakan} {sida} i en vakker hage. Den het {suankhwan}.', do: [['mood', 'sida', 'sad']] },
          { n: 'Men {totsakan} kunne ikke komme nær henne, for {sida} var så god og så ren i hjertet.' },
          { n: '{sida} ville bare hjem til {ram}. Hver kveld så hun mot himmelen og tenkte på ham.', do: [['mood', 'sida', 'sad']] },
        ],
      },
      {
        id: 'ring', title: 'Ringen', bg: 'forest',
        actors: {
          ram: { kind: 'ram', x: -200, y: 800, s: 0.95 },
          lak: { kind: 'lak', x: -400, y: 800, s: 0.9 },
          sadayu: { kind: 'sadayu', x: 1180, y: 810, s: 0.75, flip: true },
          ring: { kind: 'ring', x: 1060, y: 740, s: 1 },
        },
        steps: [
          { n: '{ram} og {lak} kom tilbake til hytta. Den var tom! «{sida}! Hvor er du?»', do: [['go', 'ram', { x: 420 }, 1500], ['go', 'lak', { x: 230 }, 1500], ['mood', 'ram', 'sad'], ['mood', 'sadayu', 'sad']] },
          { n: 'De lette overalt. Under et stort tre fant de fuglen {sadayu}.' },
          { task: 'drag', say: 'Hjelp {sadayu} å gi ringen til {ram}. Dra ringen bort til ham!', item: 'ring', target: 'ram' },
          { n: '«Det var {totsakan},» sa {sadayu}. «Han tok {sida} med seg til {longka}.»' },
          { n: '«{th:ขอบคุณ=Khop khun}, {sadayu},» sa {ram}. Det betyr takk.', word: 'khopkhun' },
          { n: 'Så lukket den modige fuglen øynene for alltid. {ram} skjøt en pil som ble til ild, og ga {sadayu} en flott avskjed. Brødrene glemte ham aldri.' },
          { n: '{ram} holdt ringen tett inntil hjertet. «Vi skal finne deg, {sida}!»', do: [['mood', 'ram', 'happy']] },
        ],
      },
      {
        id: 'next', title: 'Hva skjer nå?', bg: 'shore',
        actors: {
          lak: { kind: 'lak', x: 260, y: 800, s: 0.85 },
          ram: { kind: 'ram', x: 450, y: 800, s: 0.9 },
          hanuman: { kind: 'hanuman', x: 1800, y: 790, s: 0.95, flip: true },
        },
        steps: [
          { n: 'Brødrene gikk og gikk, helt til de kom til det store havet. Men hvordan skulle de komme over til {longka}?' },
          { n: 'Snart skulle de møte en hvit ape med store krefter. Han het {hanuman}!', word: 'ling', do: [['go', 'hanuman', { x: 1150 }, 1200], ['fx', 'sparkle', 1150, 500]] },
          { n: 'Det får du høre om i del to. Men først: hvor mye husker du?' },
        ],
      },
    ],
    quiz: [
      { q: 'Hva heter lillebroren til {ram}?', opts: [{ t: 'Pra Lak', e: '👦' }, { t: 'Totsakan', e: '👹' }, { t: 'Hanuman', e: '🐒' }], a: 0 },
      { q: 'Hvor mange ansikter har {totsakan}?', opts: [{ t: 'To', e: '2️⃣' }, { t: 'Ti – sip!', e: '🔟' }, { t: 'Fem', e: '5️⃣' }], a: 1 },
      { listen: 'yak', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'fugl', e: '🐦' }, { t: 'troll', e: '👹' }, { t: 'ring', e: '💍' }], a: 1 },
      { q: 'Hva forvandlet trollet {marit} seg til?', opts: [{ t: 'En fugl', e: '🐦' }, { t: 'En ape', e: '🐒' }, { t: 'En gullhjort', e: '🦌' }], a: 2 },
      { listen: 'kwang', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'hjort', e: '🦌' }, { t: 'skog', e: '🌳' }, { t: 'hav', e: '🌊' }], a: 0 },
      { q: 'Hvem kom til {sida}, forkledd som en eremitt?', opts: [{ t: 'Pra Lak', e: '👦' }, { t: 'Totsakan', e: '👹' }, { t: 'Kongen', e: '👑' }], a: 1 },
      { q: 'Hva ga fuglen {sadayu} til {ram}?', opts: [{ t: 'En pil', e: '🏹' }, { t: 'En krone', e: '👑' }, { t: 'Ringen til Sida', e: '💍' }], a: 2 },
      { listen: 'khopkhun', q: 'Hør godt! Hva betyr dette ordet?', opts: [{ t: 'takk', e: '💛' }, { t: 'hei', e: '🙏' }, { t: 'hjelp!', e: '🆘' }], a: 0 },
      { q: 'Hvor tok {totsakan} {sida} med seg?', opts: [{ t: 'Til Ayutthaya', e: '🏯' }, { t: 'Til Longka', e: '🏝️' }, { t: 'Til skogen', e: '🌳' }], a: 1 },
    ],
  },
  {
    id: 2, title: 'Hanuman, den hvite apen', th: 'หนุมาน', tr: 'ha-nu-maan', ready: false,
    blurb: 'Pra Ram møter apekongene og den sterke, hvite apen Hanuman – som hopper over havet til Longka.',
  },
  {
    id: 3, title: 'Broen over havet', th: 'จองถนน', tr: 'tjång ta-non', ready: false,
    blurb: 'Apene bygger en bro av stein helt over havet til Longka.',
  },
  {
    id: 4, title: 'Det store slaget', th: 'ศึกลงกา', tr: 'suek long-kaa', ready: false,
    blurb: 'Pra Ram, Pra Lak og Hanuman kjemper mot trollkongen Totsakan for å få Sida hjem.',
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
  welcome: 'Velkommen til {ramakien}! Det er et gammelt eventyr fra Thailand, om prins {ram} og trollkongen {totsakan}.',
  right: 'Riktig! Så flink du er!',
  wrong: 'Nesten! Prøv en gang til.',
  quizStart: 'Nå skal vi se hva du husker!',
  done: 'Hurra! Du klarte hele del en! Du har fått en stjerne, og nye thai-ord i ordboka di.',
  means: 'Det betyr',
  notHere: 'Ikke her!',
  found: 'Der er den!',
  tapAgain: 'Trykk igjen!',
  thanks: 'Bra jobbet!',
  soon: 'Denne delen kommer snart!',
  book: 'Her er ordboka di. Trykk på et ord for å høre det på thai.',
};
if (typeof module !== 'undefined') module.exports = RK;
