'use strict';
/* Norske eventyr – fortellingene. Hvert eventyr er én del: story.js (Bukkene Bruse), story2.js (Pannekaken),
   story3.js (Askeladden som kappåt med trollet) og story4.js (Gutten som gikk til nordenvinden).
   Tekstene følger Asbjørnsen og Moe, med de faste replikkene og reglene slik barna kjenner dem. Se README.md for hva som er mildnet.
   Hver del har scener. En scene har bakgrunn, figurer og steg.
   Steg:  { n: 'fortellertekst', do: [...] }  eller  { task: 'type', say: '...', ... }
   Handlinger i do: ['bg', navn] ['put', id, {x,y,s,flip}] ['go', id, {x,y,s,flip}, ms] ['hide', id] ['show', id] ['kind', id, figur]
                    ['fx', 'poof'|'sparkle', x, y] ['mood', id, 'happy'|'sad'|'scared'|'angry'|'sleep']
   Oppgaver: tapNames, walk, countTap, chase, reveal, flap, drag (se js/game.js).
   Scenen er 1600 x 900, bakken er ved y ≈ 800. Det man skal trykke på, må stå ved y ≤ 850. */
var RK = window.RK = window.RK || {};

/* Innstillinger for spillmotoren. */
RK.GAME = {
  save: 'eventyr-v1',
  titleBg: 'seter',
  title: [['troll', 1300, 860, 0.8, true, 'happy'], ['bukk3', 560, 850, 0.95, false, 'happy'], ['pannekake', 900, 850, 1.1, false, 'happy'], ['askeladd', 220, 850, 0.8, false, 'happy']],
  end: 'Nå har du hørt alle de fire eventyrene!',
};
/* Navneskilt og hilsen når man trykker på en figur (tapNames). */
RK.NAMES = {
  bukk1: ['Den minste bukken', 'Hei, minste Bukken Bruse!'],
  bukk2: ['Den mellomste bukken', 'Hei, mellomste Bukken Bruse!'],
  bukk3: ['Den store bukken', 'Hei, store Bukken Bruse!'],
  far: ['Faren', 'God dag, far!'],
  bror1: ['Den eldste', 'Hei, eldste bror!'],
  bror2: ['Den mellomste', 'Hei, mellomste bror!'],
  askeladd: ['Askeladden', 'Hei, Askeladden!'],
  nordenvind: ['Nordenvinden', 'God dag, nordenvind!'],
};
for (const k of Object.keys(RK.NAMES)) { const [no, hi] = RK.NAMES[k]; RK.NAMES[k] = no; (RK.HELLO = RK.HELLO || {})[k] = hi; }
RK.hello = (k) => RK.HELLO[k];
/* Tallene sies høyt når man teller. */
RK.NUMBERS = ['Én.', 'To.', 'Tre.', 'Fire.', 'Fem.', 'Seks.', 'Sju.', 'Åtte.', 'Ni.', 'Ti.'];
/* All tale er norsk. (Lydmotoren er den samme som i thai-eventyrene, der en setning kan ha biter på to språk.) */
RK.plain = (text) => text;
RK.parts = (text) => [{ lang: 'no', text }];
RK.speechKey = (text) => text;
/* Faste setninger spillet sier. */
RK.LINES = {
  welcome: 'Velkommen til eventyrstund! Her er fire gamle, norske eventyr. Velg et eventyr og trykk på spill.',
  right: 'Riktig! Så flink du er!',
  wrong: 'Nesten! Prøv en gang til.',
  quizStart: 'Nå skal vi se hva du husker!',
  done: 'Hurra! Du har hørt hele eventyret, og fått en stjerne.',
  doneAll: 'Hurra! Nå har du hørt alle de fire eventyrene, og fått en stjerne.',
  tapAgain: 'Trykk igjen!',
  soon: 'Dette eventyret kommer snart!',
};

const bro = (b, small) => ({ troll: { kind: 'troll', x: 800, y: 850, s: 0.4, flip: true }, ...small, [b.id]: { kind: b.kind, x: 110, y: 650, s: b.s } });
const trollOpp = [['go', 'troll', { x: 1040, y: 650, s: 0.72 }, 500], ['mood', 'troll', 'angry']];
const trollNed = [['go', 'troll', { x: 800, y: 850, s: 0.4 }, 600], ['mood', 'troll', 'calm']];

RK.PARTS = [
  {
    id: 1, title: 'De tre bukkene Bruse', e: '🐐', ready: true,
    blurb: 'Tre bukker skal til seters og gjøre seg fete. Men under broen bor det et stort, fælt troll.',
    scenes: [
      {
        id: 'hjemme', title: 'Tre bukker', bg: 'dal',
        actors: {
          b1: { kind: 'bukk1', x: 430, y: 810, s: 0.6 },
          b2: { kind: 'bukk2', x: 760, y: 810, s: 0.85 },
          b3: { kind: 'bukk3', x: 1150, y: 810, s: 1.1 },
        },
        steps: [
          { n: 'Det var en gang tre bukker som skulle gå til seters og gjøre seg fete. Og alle tre så het de Bukken Bruse.' },
          { task: 'tapNames', say: 'Trykk på hver av bukkene, og si hei!', targets: ['b1', 'b2', 'b3'] },
          { n: 'Én var liten, én var mellomstor, og én var stor og sterk.', do: [['mood', 'b1', 'happy'], ['mood', 'b2', 'happy'], ['mood', 'b3', 'happy']] },
          { task: 'walk', say: 'Hjelp bukkene å gå til seters. Trykk på skjermen!', group: ['b1', 'b2', 'b3'], taps: 5, dx: 180 },
        ],
      },
      {
        id: 'minste', title: 'Den minste bukken', bg: 'bro',
        actors: bro({ id: 'b1', kind: 'bukk1', s: 0.5 }, {}),
        steps: [
          { n: 'På veien var det en bro over en foss, som de skulle over.' },
          { n: 'Og under den broen bodde et stort, fælt troll, med øyne som tinntallerkener og nese så lang som et riveskaft.' },
          { task: 'reveal', say: 'Hvem er det som bor under broen? Trykk på trollet!', target: 'troll' },
          { n: 'Først kom den minste Bukken Bruse og skulle over broen.', do: [['go', 'troll', { y: 800 }, 200], ['go', 'troll', { y: 850 }, 200]] },
          { task: 'walk', say: 'Hjelp bukken ut på broen. Trykk på skjermen!', group: ['b1'], taps: 4, dx: 110 },
          { n: 'Tripp trapp, tripp trapp, sa det i broen.' },
          { n: '«Hvem er det som tripper på min bro?» skrek trollet.', do: [...trollOpp, ['mood', 'b1', 'scared']] },
          { n: '«Å, det er den minste Bukken Bruse. Jeg skal til seters og gjøre meg fet», sa bukken. Den var så fin i målet.' },
          { n: '«Nå kommer jeg og tar deg!» sa trollet.', do: [['go', 'troll', { x: 960 }, 300]] },
          { n: '«Å nei, ta ikke meg, for jeg er så liten, jeg. Vent bare litt, så kommer den mellomste Bukken Bruse. Han er mye større.»' },
          { n: '«Ja nok», sa trollet.', do: trollNed },
          { n: 'Og så fikk den minste bukken gå over broen.', do: [['mood', 'b1', 'happy'], ['go', 'b1', { x: 1440 }, 2000]] },
        ],
      },
      {
        id: 'mellomste', title: 'Den mellomste bukken', bg: 'bro',
        actors: bro({ id: 'b2', kind: 'bukk2', s: 0.7 }, { b1: { kind: 'bukk1', x: 1440, y: 650, s: 0.5 } }),
        steps: [
          { n: 'Om en liten stund kom den mellomste Bukken Bruse og skulle over broen.' },
          { task: 'walk', say: 'Hjelp bukken ut på broen. Trykk på skjermen!', group: ['b2'], taps: 4, dx: 110 },
          { n: 'Tripp trapp, tripp trapp, tripp trapp, sa det i broen.' },
          { n: '«Hvem er det som tripper på min bro?» skrek trollet.', do: [...trollOpp, ['mood', 'b2', 'scared']] },
          { n: '«Å, det er den mellomste Bukken Bruse, som skal til seters og gjøre seg fet», sa bukken. Den var ikke så fin i målet, den.' },
          { n: '«Nå kommer jeg og tar deg!» sa trollet.', do: [['go', 'troll', { x: 960 }, 300]] },
          { n: '«Å nei, ta ikke meg, men vent litt, så kommer den store Bukken Bruse. Han er mye, mye større.»' },
          { n: '«Ja nok da», sa trollet.', do: trollNed },
          { n: 'Og så fikk den mellomste bukken også gå over broen.', do: [['mood', 'b2', 'happy'], ['go', 'b2', { x: 1530 }, 2000]] },
        ],
      },
      {
        id: 'store', title: 'Den store bukken', bg: 'bro',
        actors: bro({ id: 'b3', kind: 'bukk3', s: 0.9 }, { b1: { kind: 'bukk1', x: 1400, y: 650, s: 0.5 }, b2: { kind: 'bukk2', x: 1520, y: 650, s: 0.7 } }),
        steps: [
          { n: 'Rett som det var, så kom den store Bukken Bruse.' },
          { task: 'walk', say: 'Hjelp bukken ut på broen. Trykk på skjermen!', group: ['b3'], taps: 4, dx: 110 },
          { n: 'Tripp trapp, tripp trapp, tripp trapp, sa det i broen. Bukken var så tung at broen både knaket og braket under den!' },
          { n: '«Hvem er det som tramper på min bro?» skrek trollet.', do: trollOpp },
          { n: '«Det er den store Bukken Bruse!» sa bukken. Den var så grov i målet.', do: [['mood', 'b3', 'angry']] },
          { n: '«Nå kommer jeg og tar deg!» skrek trollet.', do: [['go', 'troll', { x: 980 }, 300]] },
          { n: '«Ja, kom du! Jeg har to spyd, med dem skal jeg stinge dine øyne ut! Jeg har to store kampesteiner, med dem skal jeg knuse både marg og bein!» sa bukken.' },
          { task: 'flap', say: 'Trykk fort, fort! Hjelp den store bukken å stange trollet!', bird: 'b3', taps: 8, to: [800, 650], sfx: 'step' },
          { n: 'Og så røk bukken på trollet og stanget det utfor broen, rett ned i fossen. Plask!', do: [['mood', 'troll', 'scared'], ['go', 'troll', { x: 1200, y: 380 }, 400], ['go', 'troll', { x: 1240, y: 1300 }, 700], ['fx', 'poof', 1200, 800]] },
          { n: 'Og så gikk den store bukken til seters, den også.', do: [['mood', 'b3', 'happy'], ['go', 'b3', { x: 1750 }, 2200], ['go', 'b1', { x: 1700 }, 1500], ['go', 'b2', { x: 1800 }, 1800]] },
        ],
      },
      {
        id: 'seter', title: 'På seteren', bg: 'seter',
        actors: {
          b1: { kind: 'bukk1', x: 330, y: 800, s: 0.6 },
          b2: { kind: 'bukk2', x: 700, y: 800, s: 0.8 },
          b3: { kind: 'bukk3', x: 1120, y: 800, s: 1 },
          g1: { kind: 'gress', x: 170, y: 850, s: 0.9 }, g2: { kind: 'gress', x: 510, y: 850, s: 0.9 }, g3: { kind: 'gress', x: 900, y: 850, s: 0.9 },
          g4: { kind: 'gress', x: 1330, y: 850, s: 0.9 }, g5: { kind: 'gress', x: 1480, y: 800, s: 0.9 }, g6: { kind: 'gress', x: 560, y: 760, s: 0.8 },
        },
        steps: [
          { n: 'På seteren var gresset grønt og saftig.', do: [['mood', 'b1', 'happy'], ['mood', 'b2', 'happy'], ['mood', 'b3', 'happy']] },
          { task: 'countTap', say: 'Hjelp bukkene å spise! Trykk på gresstustene, og tell.', targets: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'],
            dest: [[410, 690, 0.1], [410, 690, 0.1], [800, 640, 0.1], [1250, 600, 0.1], [1250, 600, 0.1], [800, 640, 0.1]] },
          { n: 'Der ble bukkene så fete, så fete at de nesten ikke orket å gå hjem igjen.', do: [['kind', 'b1', 'bukk1fet'], ['kind', 'b2', 'bukk2fet'], ['kind', 'b3', 'bukk3fet'], ['fx', 'sparkle', 760, 560]] },
          { n: 'Og er ikke fettet gått av dem, så er de det ennå.' },
          { n: 'Og snipp, snapp, snute, her er det eventyret ute.' },
        ],
      },
    ],
    quiz: [
      { q: 'Hvor skulle de tre bukkene?', opts: [{ t: 'Til byen', e: '🏘️' }, { t: 'Til seters', e: '⛰️' }, { t: 'Til havet', e: '🌊' }], a: 1 },
      { q: 'Hvem bodde under broen?', opts: [{ t: 'Et troll', e: '🧌' }, { t: 'En gris', e: '🐷' }, { t: 'En fisk', e: '🐟' }], a: 0 },
      { q: 'Hva sa det i broen når bukkene gikk?', opts: [{ t: 'Pling plong', e: '🔔' }, { t: 'Nøff nøff', e: '🐽' }, { t: 'Tripp trapp', e: '🐾' }], a: 2 },
      { q: 'Hvem stanget trollet ned i fossen?', opts: [{ t: 'Den minste bukken', e: '🐐' }, { t: 'Den store bukken', e: '💪' }, { t: 'Den mellomste bukken', e: '🐏' }], a: 1 },
      { q: 'Hva skulle bukkene gjøre på seteren?', opts: [{ t: 'Spise seg fete', e: '🌱' }, { t: 'Sove', e: '😴' }, { t: 'Bade', e: '🛁' }], a: 0 },
    ],
  },
];
if (typeof module !== 'undefined') module.exports = RK;
